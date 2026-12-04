import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  checkAuthSubjectRateLimit,
  consumeRateLimit,
  generateSixDigitAuthCode,
  getIdempotencyKey,
  isAuthCodeRoute,
  isProtectedAccountEligible,
  logAuthEmailWarning,
  reserveBillingUsage,
  resolveClientIp,
  revokeInsForgeSession,
  safeAuthErrorMessage,
} from './security-controls.mjs';

test('only active and explicitly verified profiles pass protected account checks', () => {
  assert.equal(isProtectedAccountEligible({ account_status: 'active', email_verified: true }), true);
  assert.equal(isProtectedAccountEligible({ account_status: 'suspended', email_verified: true }), false);
  assert.equal(isProtectedAccountEligible({ account_status: 'active', email_verified: false }), false);
  assert.equal(isProtectedAccountEligible({ account_status: 'active' }), false);
  assert.equal(isProtectedAccountEligible(null), false);
});

test('idempotency keys are stable and bounded', () => {
  assert.equal(getIdempotencyKey('client-key-1', 'request-1'), 'client-key-1');
  assert.equal(getIdempotencyKey(undefined, 'request-1'), 'request-1');
  assert.throws(() => getIdempotencyKey('bad key', 'request-1'), { code: 'INVALID_IDEMPOTENCY_KEY' });
  assert.throws(() => getIdempotencyKey('x'.repeat(129), 'request-1'), { code: 'INVALID_IDEMPOTENCY_KEY' });
});

test('billing reservation uses the atomic RPC and forwards its idempotency key', async () => {
  let call;
  const database = {
    async rpc(name, args) {
      call = { name, args };
      return { data: [{ allowed: true, replayed: false, checks_used: 1 }], error: null };
    },
  };

  const result = await reserveBillingUsage(database, 'bill-test', 'same-request');

  assert.deepEqual(call, {
    name: 'reserve_billing_usage',
    args: { p_billing_usage_id: 'bill-test', p_idempotency_key: 'same-request' },
  });
  assert.deepEqual(result, { allowed: true, replayed: false, checks_used: 1 });
});

test('billing reservation fails closed when RPC fails or returns no decision', async () => {
  await assert.rejects(
    reserveBillingUsage({ rpc: async () => ({ data: null, error: new Error('database detail') }) }, 'bill', 'key'),
    /Unable to reserve billing usage/,
  );
  await assert.rejects(
    reserveBillingUsage({ rpc: async () => ({ data: [], error: null }) }, 'bill', 'key'),
    /invalid result/,
  );
});

test('backend auth uses fresh profile data and enforces the shared eligibility policy', async () => {
  const source = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /profileCache/);
  assert.match(source, /isProtectedAccountEligible\(profile\)/);
});

test('auth context does not log tokens or authentication session objects', async () => {
  const source = await readFile(new URL('../src/context/AuthContext.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /console\.(?:debug|log|info|warn|error)\s*\([^;\n]*(?:token|accessToken|refreshToken)/i);
  assert.doesNotMatch(source, /console\.(?:debug|log|info|warn|error)\s*\([^;\n]*currentUser/i);
});

test('legacy InsForge test contains no hardcoded admin-key literal or live admin client', async () => {
  const source = await readFile(new URL('../test_insforge.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /ik_[a-f0-9]{24,}/i);
  assert.doesNotMatch(source, /createAdminClient/);
  assert.doesNotMatch(source, /INSFORGE_API_KEY\s*=/);
});

test('CORS permits the idempotency header used by signup checks', async () => {
  const source = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  assert.match(source, /Access-Control-Allow-Headers[^\n]*Idempotency-Key/);
});

test('logout attempts upstream session revocation and clears the browser SDK session', async () => {
  const backend = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  const frontend = await readFile(new URL('../src/context/AuthContext.jsx', import.meta.url), 'utf8');
  assert.equal(backend.includes('revokeInsForgeSession(INSFORGE_URL, token, fetch)'), true);
  assert.match(frontend, /insforgeBrowserClient\.auth\.signOut\(\)/);
});

test('auth email warning logs and errors never include one-time codes or raw provider details', async () => {
  const sensitiveValues = ['otp-sentinel-verify', 'otp-sentinel-reset'];
  const capturedLogs = [];
  const mockLogger = { warn: (...args) => capturedLogs.push(args.join(' ')) };

  logAuthEmailWarning(mockLogger, 'verification-email-delivery-failed', new Error(sensitiveValues[0]));
  logAuthEmailWarning(mockLogger, 'reset-email-sandbox-restricted', new Error(sensitiveValues[1]));
  logAuthEmailWarning(mockLogger, 'verification-code-storage-failed', new Error(sensitiveValues[0]));

  assert.equal(capturedLogs.length, 3);
  assert.equal(sensitiveValues.some((value) => capturedLogs.join(' ').includes(value)), false);
  assert.equal(isAuthCodeRoute('/api/auth/verify-email'), true);
  assert.equal(isAuthCodeRoute('/api/auth/reset-password'), true);
  assert.equal(isAuthCodeRoute('/api/admin/settings'), false);
  assert.equal(safeAuthErrorMessage('/api/auth/verify-email', sensitiveValues[0]), 'Authentication request failed. Please check your details and try again.');
  assert.equal(safeAuthErrorMessage('/api/admin/settings', 'admin failure'), 'admin failure');

  const source = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /console\.(?:log|warn|error)\s*\([^;\n]*(?:verifyCode|resetCode)/i);
  assert.match(source, /logAuthEmailWarning\(console, 'verification-email-delivery-failed'\)/);
  assert.equal(source.includes('sendVerificationEmail({ email: parsed.email, code: verifyCode, name: fullName })'), true);
  assert.equal(source.includes('sendVerificationEmail({ email, code: verifyCode })'), true);
  assert.equal(source.includes('sendPasswordResetEmail({ email, code: resetCode })'), true);
});
test('backend logout proxy forwards bearer and distinguishes upstream success, HTTP error, and network error', async (t) => {
  const token = 'test-only-session-token';
  let capturedRequest;
  const status = await revokeInsForgeSession('https://insforge.test.invalid/', token, async (url, options) => {
    capturedRequest = { url: String(url), options };
    return { ok: true, status: 204 };
  });
  assert.equal(status, 'confirmed');
  assert.equal(capturedRequest.url.endsWith('/api/auth/logout?client_type=mobile'), true);
  assert.equal(capturedRequest.options.method, 'POST');
  assert.equal(capturedRequest.options.headers.Authorization === 'Bearer ' + token, true);

  for (const failure of [
    { name: 'HTTP error', fetchImpl: async () => ({ ok: false, status: 503 }) },
    { name: 'network error', fetchImpl: async () => { throw new TypeError('mock network failure'); } },
  ]) {
    await t.test(failure.name, async () => {
      await assert.rejects(
        revokeInsForgeSession('https://insforge.test.invalid', token, failure.fetchImpl),
        (error) => error.status === 502 && error.code === 'SESSION_REVOKE_FAILED' && error.message === 'Could not revoke the session.',
      );
    });
  }

  assert.equal(await revokeInsForgeSession('https://insforge.test.invalid', '', async () => { throw new Error('must not fetch'); }), 'not_attempted');
});
test('auth codes use a cryptographic six-digit range', () => {
  let calledWith;
  const code = generateSixDigitAuthCode((min, max) => {
    calledWith = [min, max];
    return 999999;
  });
  assert.deepEqual(calledWith, [100000, 1000000]);
  assert.equal(code, '999999');
  assert.throws(() => generateSixDigitAuthCode(() => 99999), RangeError);
});

test('auth subject limits cover login, verification, resend, reset, and password update', () => {
  const buckets = new Map();
  const path = '/api/auth/login';
  for (let attempt = 0; attempt < 8; attempt += 1) {
    assert.equal(checkAuthSubjectRateLimit(buckets, path, 'User@Example.Test', 1000), null);
  }
  const limited = checkAuthSubjectRateLimit(buckets, path, ' user@example.test ', 1000);
  assert.equal(limited.status, 429);
  assert.equal(limited.retryAfter, 900);
  assert.equal([...buckets.keys()].some((key) => key.includes('user@example.test')), false);

  for (const authPath of [
    '/api/auth/signup',
    '/api/auth/resend-verification',
    '/api/auth/reset-password',
    '/api/auth/update-password',
  ]) {
    assert.equal(checkAuthSubjectRateLimit(buckets, authPath, 'user@example.test', 1000), null);
  }
  assert.equal(checkAuthSubjectRateLimit(buckets, '/api/auth/login', '', 1000), null);
});

test('rate limit buckets allow configured attempts, block the next, and reset after expiry', () => {
  const buckets = new Map();
  assert.equal(consumeRateLimit(buckets, 'login:test', 2, 1000, 100), null);
  assert.equal(consumeRateLimit(buckets, 'login:test', 2, 1000, 101), null);
  assert.equal(consumeRateLimit(buckets, 'login:test', 2, 1000, 102).status, 429);
  assert.equal(consumeRateLimit(buckets, 'login:test', 2, 1000, 1100), null);
});

test('client IP selection ignores arbitrary forwarded headers outside Vercel and prefers Vercel trusted header', () => {
  assert.equal(resolveClientIp({ 'x-forwarded-for': 'spoofed, proxy' }, '127.0.0.1', false), '127.0.0.1');
  assert.equal(resolveClientIp({ 'x-vercel-forwarded-for': '198.51.100.7, 10.0.0.1', 'x-forwarded-for': 'spoofed' }, '127.0.0.1', true), '198.51.100.7');
});
test('backend applies per-account limits after parsing auth request bodies and uses secure OTP generation', async () => {
  const source = await readFile(new URL('./index.mjs', import.meta.url), 'utf8');
  assert.equal(source.includes('checkAuthSubjectRateLimit(rateBuckets, url.pathname, body.email)'), true);
  assert.equal(source.includes('generateSixDigitAuthCode()'), true);
  assert.equal(source.includes('String(Math.floor(100000 + Math.random() * 900000))'), false);
  assert.equal(source.includes("url.pathname === '/api/auth/reset-password', limit: 10"), true);
  assert.equal(source.includes("url.pathname === '/api/auth/update-password', limit: 10"), true);
});