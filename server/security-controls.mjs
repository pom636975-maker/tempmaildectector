import { createHash, randomInt } from 'node:crypto';

export function isProtectedAccountEligible(profile) {
  return profile?.account_status === 'active' && profile?.email_verified === true;
}

export function getIdempotencyKey(headerValue, requestId) {
  if (headerValue === undefined || headerValue === null || headerValue === '') {
    return requestId;
  }

  const key = String(headerValue);
  if (!/^[\x21-\x7e]{1,128}$/.test(key)) {
    const error = new Error('Idempotency-Key must be 1-128 printable non-space ASCII characters.');
    error.status = 400;
    error.code = 'INVALID_IDEMPOTENCY_KEY';
    throw error;
  }
  return key;
}

export async function reserveBillingUsage(database, billingUsageId, idempotencyKey) {
  const { data, error } = await database.rpc('reserve_billing_usage', {
    p_billing_usage_id: billingUsageId,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    throw new Error('Unable to reserve billing usage.');
  }

  const reservation = Array.isArray(data) ? data[0] : data;
  if (!reservation || typeof reservation.allowed !== 'boolean' || typeof reservation.replayed !== 'boolean') {
    throw new Error('Billing usage reservation returned an invalid result.');
  }
  return reservation;
}

const AUTH_EMAIL_WARNING_MESSAGES = Object.freeze({
  'verification-email-delivery-failed': '[auth] Verification email delivery failed.',
  'verification-code-storage-failed': '[auth] Verification code could not be stored.',
  'reset-email-sandbox-restricted': '[auth] Password reset email is unavailable in the provider test sandbox.',
});

export function logAuthEmailWarning(logger, event) {
  const message = AUTH_EMAIL_WARNING_MESSAGES[event];
  if (message && typeof logger?.warn === 'function') logger.warn(message);
}

export function isAuthCodeRoute(pathname) {
  return /^\/api\/auth\/(?:signup|verify-email|resend-verification|reset-password|update-password)$/.test(pathname);
}

export function safeAuthErrorMessage(pathname, message) {
  return isAuthCodeRoute(pathname)
    ? 'Authentication request failed. Please check your details and try again.'
    : (message || 'Server error');
}
export async function revokeInsForgeSession(baseUrl, token, fetchImpl = globalThis.fetch) {
  if (!token) return 'not_attempted';

  let response;
  try {
    response = await fetchImpl(String(baseUrl).replace(/\/+$/, '') + '/api/auth/logout?client_type=mobile', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    });
  } catch {
    const error = new Error('Could not revoke the session.');
    error.status = 502;
    error.code = 'SESSION_REVOKE_FAILED';
    throw error;
  }

  if (!response?.ok) {
    const error = new Error('Could not revoke the session.');
    error.status = 502;
    error.code = 'SESSION_REVOKE_FAILED';
    throw error;
  }
  return 'confirmed';
}
const AUTH_SUBJECT_RATE_POLICIES = Object.freeze({
  '/api/auth/signup': { limit: 5, windowMs: 60 * 60 * 1000, name: 'signup' },
  '/api/auth/verify-email': { limit: 5, windowMs: 15 * 60 * 1000, name: 'verification' },
  '/api/auth/resend-verification': { limit: 3, windowMs: 60 * 60 * 1000, name: 'verification resend' },
  '/api/auth/reset-password': { limit: 3, windowMs: 60 * 60 * 1000, name: 'password reset' },
  '/api/auth/update-password': { limit: 5, windowMs: 15 * 60 * 1000, name: 'password update' },
});

export function generateSixDigitAuthCode(random = randomInt) {
  const value = random(100000, 1000000);
  if (!Number.isInteger(value) || value < 100000 || value >= 1000000) {
    throw new RangeError('Secure auth code generator returned an invalid value.');
  }
  return String(value);
}

export function consumeRateLimit(buckets, key, limit, windowMs, now = Date.now(), name = 'requests') {
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  bucket.count += 1;
  if (bucket.count <= limit) return null;

  const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return {
    status: 429,
    retryAfter,
    message: 'Too many ' + name + ' requests. Try again in ' + retryAfter + ' seconds.',
  };
}

export function checkAuthSubjectRateLimit(buckets, pathname, email, now = Date.now()) {
  const policy = AUTH_SUBJECT_RATE_POLICIES[pathname];
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!policy || !normalizedEmail) return null;

  const subjectHash = createHash('sha256').update(normalizedEmail).digest('hex');
  return consumeRateLimit(
    buckets,
    'auth-subject:' + pathname + ':' + subjectHash,
    policy.limit,
    policy.windowMs,
    now,
    policy.name,
  );
}

export function resolveClientIp(headers, remoteAddress, isVercel) {
  const values = headers || {};
  const trustedForwarded = isVercel
    ? (values['x-vercel-forwarded-for'] || values['x-forwarded-for'])
    : null;
  const candidate = Array.isArray(trustedForwarded) ? trustedForwarded[0] : trustedForwarded;
  return String(candidate || remoteAddress || '').split(',')[0].trim() || 'unknown';
}