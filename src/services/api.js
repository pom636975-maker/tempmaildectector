const API_BASE = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8787' : '');

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function request(path, options = {}, attempt = 0) {
  const token = localStorage.getItem('stravo_access_token');
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (attempt === 0) {
      await wait(500);
      return request(path, options, 1);
    }
    throw new Error('Could not reach STRAVOTECH. Check your connection and try again.', { cause: error });
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const serverCode = body.error?.code || body.code || '';
    const serverMessage = body.error?.message || body.message || (typeof body.error === 'string' ? body.error : '') || 'Request failed';
    const shouldInvalidateSession =
      path !== '/api/auth/login' &&
      (res.status === 401 ||
        (res.status === 403 && ['ACCOUNT_SUSPENDED', 'EMAIL_NOT_VERIFIED'].includes(serverCode)));

    if (shouldInvalidateSession) {
      localStorage.removeItem('stravo_access_token');
      localStorage.removeItem('stravo_user');
      if (serverMessage) {
        sessionStorage.setItem('stravo_auth_notice', serverMessage);
      }
      window.dispatchEvent(new CustomEvent('stravo:auth-expired', {
        detail: { code: serverCode, message: serverMessage, status: res.status },
      }));
    }
    const error = new Error(serverMessage);
    error.code = serverCode;
    error.requestId = body.requestId;
    error.status = res.status;
    throw error;
  }
  return body;
}

export const authApi = {
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  verifyEmail: (payload) => request('/api/auth/verify-email', { method: 'POST', body: JSON.stringify(payload) }),
  resendVerification: (email) => request('/api/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  resetPassword: (email) => request('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ email }) }),
  updatePassword: (email, otp, password) => request('/api/auth/update-password', { method: 'POST', body: JSON.stringify({ email, otp, password }) }),
};

export const joinEarlyAccess = (email) =>
  request('/api/early-access', { method: 'POST', body: JSON.stringify({ email }) });

export const checkSignupRisk = (payload) =>
  request('/api/risk-simulator', { method: 'POST', body: JSON.stringify(payload) });

export const getDashboardMetrics = () => request('/api/dashboard/metrics');
export const getRiskEvents = () => request('/api/risk-events');
export const getRiskEvent = (id) => request(`/api/risk-events/${id}`);
export const getApiKeys = () => request('/api/api-keys');
export const createApiKey = (name, environment = 'live', scopes = ['signup:check']) =>
  request('/api/api-keys', { method: 'POST', body: JSON.stringify({ name, environment, scopes }) });
export const deleteApiKey = (id) => request(`/api/api-keys/${id}`, { method: 'DELETE' });
export const revokeApiKey = deleteApiKey;
export const getRules = () => request('/api/rules');
export const updateRule = (id, updates) =>
  request(`/api/rules/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
export const getAnalytics = () => request('/api/analytics');
export const getIntegrations = () => request('/api/integrations');
export const updateIntegration = (id, updates) =>
  request(`/api/integrations/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
export const getReports = () => request('/api/reports');
export const getMonthlyReport = () => request('/api/reports/monthly');
export const getAlerts = () => request('/api/alerts');
export const updateAlert = (id, updates) =>
  request(`/api/alerts/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
export const getBillingUsage = () => request('/api/billing');
export const getBillingPlans = () => request('/api/billing/plans');
export const getProjects = () => request('/api/projects');
export const createProject = (name, plan = 'Growth') =>
  request('/api/projects', { method: 'POST', body: JSON.stringify({ name, plan }) });
export const getReviewQueue = () => request('/api/review-queue');
export const updateReviewStatus = (id, status, email) =>
  request(`/api/review-queue/${id}/${status === 'approved' ? 'approve' : 'block'}`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

export const getBlocklist = () => request('/api/blocklist');
export const addBlocklistEntry = (payload) =>
  request('/api/blocklist', { method: 'POST', body: JSON.stringify(payload) });
export const removeBlocklistEntry = (id) => request(`/api/blocklist/${id}`, { method: 'DELETE' });

export const getAllowlist = () => request('/api/allowlist');
export const addAllowlistEntry = (payload) =>
  request('/api/allowlist', { method: 'POST', body: JSON.stringify(payload) });
export const removeAllowlistEntry = (id) => request(`/api/allowlist/${id}`, { method: 'DELETE' });

// ── Admin APIs ──
export const getAdminMetrics = () => request('/api/admin/metrics');
export const getAdminUsers = () => request('/api/admin/users');
export const updateAdminUser = (id, payload) => request(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteAdminUser = (id) => request(`/api/admin/users/${id}`, { method: 'DELETE' });
export const getAdminSubscriptions = () => request('/api/admin/subscriptions');
export const getAdminReviewSignups = () => request('/api/admin/signups-review');
export const updateAdminSignupStatus = (id, action) => request(`/api/admin/signups-review/${id}/${action}`, { method: 'POST' });
export const getAdminSettings = () => request('/api/admin/settings');
export const updateAdminSettings = (payload) => request('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) });
export const getPublicConfig = () => request('/api/config');
export const sendChatMessage = (messages) =>
  request('/api/chat', { method: 'POST', body: JSON.stringify({ messages }) });
