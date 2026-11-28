import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@insforge/sdk';
import { canRestoreSessionAfterLogout, logoutAndClearLocalSession } from './authLogout.mjs';

test('local logout marker prevents stale refresh-cookie session restoration', () => {
  assert.equal(canRestoreSessionAfterLogout('1', false), false);
  assert.equal(canRestoreSessionAfterLogout('1', true), true);
  assert.equal(canRestoreSessionAfterLogout(null, false), true);
});

test('logout confirms remote revocation only after backend confirmation and clears local state', async () => {
  const calls = [];
  const result = await logoutAndClearLocalSession({
    revokeRemotely: async () => { calls.push('remote'); return { ok: true, remoteRevocation: 'confirmed' }; },
    clearSdkSession: async () => { calls.push('sdk'); },
    clearAppSession: () => { calls.push('app'); },
  });

  assert.equal(result.remoteRevocation, 'confirmed');
  assert.equal(result.localCredentialsCleared, true);
  assert.equal(calls.includes('app'), true);
  assert.equal(calls.includes('sdk'), true);
});

test('HTTP and network logout failures stay unconfirmed and still clear local state', async (t) => {
  for (const failure of [
    { name: 'HTTP error', error: Object.assign(new Error('upstream failure'), { status: 502 }) },
    { name: 'network failure', error: new TypeError('network unavailable') },
  ]) {
    await t.test(failure.name, async () => {
      let sdkCleared = false;
      let appCleared = false;
      const result = await logoutAndClearLocalSession({
        revokeRemotely: async () => { throw failure.error; },
        clearSdkSession: async () => { sdkCleared = true; },
        clearAppSession: () => { appCleared = true; },
      });

      assert.equal(result.remoteRevocation, 'unconfirmed');
      assert.equal(result.localCredentialsCleared, true);
      assert.equal(sdkCleared, true);
      assert.equal(appCleared, true);
    });
  }
});

async function exerciseInstalledSdkLogout(outcome) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const oldAccessToken = 'test-only-old-access-token';
  const oldRefreshToken = 'test-only-old-refresh-token';
  globalThis.fetch = async (input, init = {}) => {
    const headers = new Headers(init.headers);
    requests.push({ url: String(input), authorization: headers.get('Authorization') });
    if (requests.length === 1 && outcome === 'network-error') throw new TypeError('mock network failure');
    const status = requests.length === 1 && outcome === 'http-error' ? 503 : 200;
    return new Response('{}', { status, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const client = createClient({ baseUrl: 'https://insforge.test.invalid', anonKey: 'test-anon-key' });
    const http = client.getHttpClient();
    http.setAuthToken(oldAccessToken);
    http.setRefreshToken(oldRefreshToken);
    const result = await client.auth.signOut();
    await http.get('/api/logout-regression-probe');

    const oldAccessTokenReused = requests.slice(1).some((request) => request.authorization === 'Bearer ' + oldAccessToken);
    return {
      signOutErrorIsNull: result.error === null,
      logoutSentOldBearer: requests[0]?.authorization === 'Bearer ' + oldAccessToken,
      oldAccessTokenReused,
      refreshTokenCleared: http.refreshToken === null,
    };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('installed SDK sends the bearer token on successful logout and clears tokens against reuse', async () => {
  const result = await exerciseInstalledSdkLogout('success');
  assert.equal(result.signOutErrorIsNull, true);
  assert.equal(result.logoutSentOldBearer, true);
  assert.equal(result.oldAccessTokenReused, false);
  assert.equal(result.refreshTokenCleared, true);
});

test('installed SDK clears local tokens after HTTP and network logout failures', async (t) => {
  for (const outcome of ['http-error', 'network-error']) {
    await t.test(outcome, async () => {
      const result = await exerciseInstalledSdkLogout(outcome);
      assert.equal(result.signOutErrorIsNull, true);
      assert.equal(result.logoutSentOldBearer, true);
      assert.equal(result.oldAccessTokenReused, false);
      assert.equal(result.refreshTokenCleared, true);
    });
  }
});
test('AuthContext exposes revocation status and clears local app credentials', async () => {
  const source = await (await import('node:fs/promises')).readFile(new URL('../context/AuthContext.jsx', import.meta.url), 'utf8');
  const checks = [
    source.includes('logoutAndClearLocalSession({'),
    source.includes('setLogoutStatus(result)'),
    source.includes("localStorage.setItem(LOCAL_LOGOUT_MARKER, '1')"),
    source.includes("localStorage.removeItem(key)"),
    source.includes('sdkHttp.setAuthToken(null)'),
    source.includes('sdkHttp.setRefreshToken(null)'),
    source.includes('canRestoreSessionAfterLogout('),
  ];
  assert.equal(checks.every(Boolean), true);
});