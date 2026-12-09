import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { getSupabaseAccessToken, hadInitialOAuthCallback, initialOAuthError, supabaseBrowserClient } from '../services/supabaseClient';
import { canRestoreSessionAfterLogout, LOCAL_LOGOUT_MARKER, logoutAndClearLocalSession } from '../services/authLogout.mjs';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (localStorage.getItem(LOCAL_LOGOUT_MARKER) === '1') {
      localStorage.removeItem('stravo_access_token');
      localStorage.removeItem('stravo_user');
      return null;
    }
    const token = localStorage.getItem('stravo_access_token');
    if (!token) {
      localStorage.removeItem('stravo_user');
      return null;
    }
    const stored = localStorage.getItem('stravo_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [logoutStatus, setLogoutStatus] = useState(null);

  useEffect(() => {
    async function syncSession() {
      try {
        setAuthError('');
        if (initialOAuthError) throw new Error(`OAuth failed: ${initialOAuthError}`);
        let token = localStorage.getItem('stravo_access_token');
        let completedOAuth = false;

        if (!canRestoreSessionAfterLogout(localStorage.getItem(LOCAL_LOGOUT_MARKER), hadInitialOAuthCallback)) {
          localStorage.removeItem('stravo_access_token');
          localStorage.removeItem('stravo_user');
          setUser(null);
          return;
        }

        if (!token || hadInitialOAuthCallback) {
          const { data, error } = await supabaseBrowserClient.auth.getSession();
          const oauthToken = data?.session?.access_token || (await getSupabaseAccessToken());
          if (hadInitialOAuthCallback && error) throw new Error(error.message);
          if (oauthToken && data?.session?.user) {
            localStorage.setItem('stravo_access_token', oauthToken);
            localStorage.removeItem(LOCAL_LOGOUT_MARKER);
            token = oauthToken;
            completedOAuth = hadInitialOAuthCallback;
          } else if (hadInitialOAuthCallback) {
            throw new Error('OAuth sign-in did not return a valid session.');
          }
        }

        if (!token) {
          setUser(null);
          return;
        }

        const { user: currentUser } = await authApi.me();
        setUser(currentUser);
        localStorage.setItem('stravo_user', JSON.stringify(currentUser));
        if (completedOAuth) sessionStorage.setItem('stravo_oauth_complete', '1');
      } catch (err) {
        // Clear stored tokens if server rejects session (401) or account is suspended/unverified (403)
        const isAccountBlocked = err.status === 403 && ['ACCOUNT_SUSPENDED', 'EMAIL_NOT_VERIFIED'].includes(err.code);
        if (err.status === 401 || isAccountBlocked) {
          localStorage.removeItem('stravo_access_token');
          localStorage.removeItem('stravo_user');
          if (isAccountBlocked && err.message) {
            sessionStorage.setItem('stravo_auth_notice', err.message);
          }
          setUser(null);
        } else {
          // On network error or maintenance mode (503), keep cached user if available
          const cachedUser = localStorage.getItem('stravo_user');
          if (cachedUser) {
            try { setUser(JSON.parse(cachedUser)); } catch (e) {}
          }
        }
        setAuthError(err.message || 'Authentication failed. Please sign in again.');
      } finally {
        setLoading(false);
      }
    }

    syncSession();

    const handleFocusRefresh = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (localStorage.getItem('stravo_access_token')) {
        syncSession();
      }
    };
    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);
    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
    };
  }, []);

  useEffect(() => {
    const handleAuthExpired = (event) => {
      if (event?.detail?.message) {
        setAuthError(event.detail.message);
      }
      setUser(null);
    };
    window.addEventListener('stravo:auth-expired', handleAuthExpired);
    return () => window.removeEventListener('stravo:auth-expired', handleAuthExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const { user: nextUser, accessToken } = await authApi.login({ email, password });
    if (!accessToken || !nextUser) throw new Error('Login did not return a valid session. Please try again.');
    localStorage.setItem('stravo_access_token', accessToken);
    localStorage.setItem('stravo_user', JSON.stringify(nextUser));
    localStorage.removeItem(LOCAL_LOGOUT_MARKER);
    setLogoutStatus(null);
    setAuthError('');
    setUser(nextUser);
    return nextUser;
  }, []);

  const signup = useCallback(async ({ email, password, fullName, deviceId }) => {
    return authApi.signup({ email, password, fullName, deviceId });
  }, []);

  const verifyEmail = useCallback(async ({ email, otp }) => {
    const { user: nextUser, accessToken, message } = await authApi.verifyEmail({ email, otp });
    if (accessToken && nextUser) {
      localStorage.setItem('stravo_access_token', accessToken);
      localStorage.setItem('stravo_user', JSON.stringify(nextUser));
      localStorage.removeItem(LOCAL_LOGOUT_MARKER);
      setLogoutStatus(null);
      setAuthError('');
      setUser(nextUser);
    }
    return { user: nextUser, message };
  }, []);

  const resendVerification = useCallback((email) => authApi.resendVerification(email), []);

  const loginWithProvider = useCallback(async (provider) => {
    const redirectTo = `${window.location.origin}/login`;
    const { data, error } = await supabaseBrowserClient.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' },
        skipBrowserRedirect: true,
      },
    });
    if (error) throw new Error(error.message);
    if (!data?.url) throw new Error(`${provider} sign-in URL was not returned by Supabase.`);
    window.location.href = data.url;
  }, []);

  const logout = useCallback(async () => {
    setLogoutStatus({ remoteRevocation: 'pending', localCredentialsCleared: false });
    const result = await logoutAndClearLocalSession({
      revokeRemotely: () => authApi.logout(),
      clearSdkSession: async () => {
        await supabaseBrowserClient.auth.signOut().catch(() => {});
      },
      clearAppSession: () => {
        let cleared = true;
        try { localStorage.setItem(LOCAL_LOGOUT_MARKER, '1'); } catch { cleared = false; }
        for (const key of ['stravo_access_token', 'stravo_user']) {
          try { localStorage.removeItem(key); } catch { cleared = false; }
        }
        setUser(null);
        setAuthError('');
        return cleared;
      },
    });
    setLogoutStatus(result);
    return result;
  }, []);

  const isDashboardEnabled = !!user && user.account_status === 'active' && user.email_verified !== false;
  const hasSession = !!localStorage.getItem('stravo_access_token');

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      authError,
      logoutStatus,
      login,
      signup,
      verifyEmail,
      resendVerification,
      loginWithProvider,
      logout,
      isAuthenticated: hasSession && !!user,
      isDashboardEnabled: hasSession && isDashboardEnabled,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
