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