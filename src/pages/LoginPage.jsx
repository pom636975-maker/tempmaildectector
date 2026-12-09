import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { Shield, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { user, login, authError, isAuthenticated, isDashboardEnabled } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedNotice = sessionStorage.getItem('stravo_auth_notice');
    if (storedNotice) {
      setError(storedNotice);
      sessionStorage.removeItem('stravo_auth_notice');
    } else if (authError && !isAuthenticated) {
      setError(authError);
    }
  }, [authError, isAuthenticated]);

  // Forgot Password state
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isDashboardEnabled) {
      const isAdmin = user?.is_admin === true;
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true });
      return;
    }
    if (sessionStorage.getItem('stravo_oauth_complete') === '1') {
      sessionStorage.removeItem('stravo_oauth_complete');
      const isAdmin = user?.is_admin === true;
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, isDashboardEnabled, navigate, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      const isAdmin = loggedInUser?.is_admin === true;
      navigate(isAdmin ? '/admin' : '/dashboard');
    } catch (err) {
      let msg = err.message || 'Login failed.';
      if (/invalid.*credential/i.test(msg)) {
        msg = 'Invalid email or password.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setResetLoading(true);
    try {
      await authApi.resetPassword(resetEmail);
      setNotice(`Reset code sent to ${resetEmail} if it exists in our system.`);
      setResetStep(2);
    } catch (err) {
      setError(err.message || 'Failed to send reset link.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setResetLoading(true);
    try {
      await authApi.updatePassword(resetEmail, resetOtp, newPassword);
      setNotice('Password updated successfully! You can now log in.');
      setIsForgotPassword(false);
      setResetStep(1);
      setResetEmail('');
      setResetOtp('');
      setNewPassword('');
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-12 bg-[#F7FAF7] text-[#141D1A] font-['Instrument_Sans',sans-serif] antialiased">
      <div className="w-full max-w-[440px] flex flex-col gap-6">
        {/* Logo Header */}
        <div className="flex items-center justify-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] rounded-md px-1 py-1"
          >
            <span className="w-9 h-9 rounded-md bg-[#0F5E4B] text-white flex items-center justify-center shadow-[0_1px_2px_rgba(15,94,75,0.28)]">
              <Shield className="w-5 h-5" />
            </span>
            <span className="font-['Wix_Madefor_Display',sans-serif] font-bold text-lg text-[#141D1A]">
              Stravotech
            </span>
          </Link>
        </div>

        {/* Auth Card */}
        <section className="bg-white border border-[#D5DFDA] rounded-lg p-8 flex flex-col gap-6 shadow-[0_8px_24px_rgba(20,29,26,0.05)]">
          <header className="flex flex-col gap-1 text-center">
            <h1 className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A]">
              {isForgotPassword ? 'Reset Password' : 'Sign in to Stravotech'}
            </h1>
            <p className="text-sm text-[#4B5954]">
              {isForgotPassword
                ? 'Enter your email to receive recovery instructions'
                : 'Access your signup risk protection dashboard'}
            </p>
          </header>

          {error && (
            <div className="p-3 rounded-md bg-[#FCECEB] border border-[#BA1A1A]/20 text-[#BA1A1A] text-xs">
              {error}
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-md bg-[#E7F6EE] border border-[#1B7A4B]/20 text-[#1B7A4B] text-xs">
              {notice}
            </div>
          )}

          {!isForgotPassword ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 w-full">
                <span className="text-xs font-semibold text-[#141D1A]">Work email</span>
                <input
                  type="email"
                  required
                  placeholder="marcus@acmecorp.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1 w-full">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#141D1A]">Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setError('');
                      setNotice('');
                    }}
                    className="text-xs text-[#0F5E4B] hover:underline"
                  >
                    Forgot?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none transition-colors"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.25),inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#004536] hover:-translate-y-px active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] focus-visible:ring-offset-2 transition-all font-medium text-sm disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Continue with Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div>
              {resetStep === 1 ? (
                <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-xs font-semibold text-[#141D1A]">Work email</span>
                    <input
                      type="email"
                      required
                      placeholder="marcus@acmecorp.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full mt-2 py-2.5 rounded-md bg-[#0F5E4B] text-white font-medium text-sm hover:bg-[#004536] disabled:opacity-60"
                  >
                    {resetLoading ? 'Sending...' : 'Send Reset Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="text-xs text-[#4B5954] hover:text-[#141D1A] text-center"
                  >
                    Back to login
                  </button>
                </form>
              ) : (
                <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-xs font-semibold text-[#141D1A]">Reset Code</span>
                    <input
                      type="text"
                      required
                      placeholder="6-digit code"
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] text-sm focus:border-[#0F5E4B]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-xs font-semibold text-[#141D1A]">New Password</span>
                    <input
                      type="password"
                      required
                      placeholder="New password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] text-sm focus:border-[#0F5E4B]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full mt-2 py-2.5 rounded-md bg-[#0F5E4B] text-white font-medium text-sm hover:bg-[#004536] disabled:opacity-60"
                  >
                    {resetLoading ? 'Updating...' : 'Update Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setResetStep(1);
                    }}
                    className="text-xs text-[#4B5954] hover:text-[#141D1A] text-center"
                  >
                    Back to login
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-[#D5DFDA] flex items-center justify-between text-xs">
            <span className="text-[#4B5954]">New to Stravotech?</span>
            <Link
              to="/signup"
              className="font-medium text-[#0F5E4B] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] rounded-xs"
            >
              Create an account
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center">
          <p className="font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954]">
            Email, IP & domain intelligence · 45ms edge latency
          </p>
        </footer>
      </div>
    </main>
  );
}
