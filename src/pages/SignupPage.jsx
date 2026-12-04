import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, ArrowRight } from 'lucide-react';

export default function SignupPage() {
  const { signup, verifyEmail, resendVerification } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [deviceId] = useState(() => {
    let id = localStorage.getItem('stravo_device_id');
    if (!id) {
      id = 'dev_' + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('stravo_device_id', id);
    }
    return id;
  });

  // State management
  const [step, setStep] = useState('signup'); // 'signup', 'verification', 'review_held'
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await signup({
        email,
        password,
        fullName,
        deviceId,
      });

      if (response?.needsVerification) {
        setMessage(response.message);
        setStep('verification');
      } else if (response?.action === 'REVIEW') {
        setStep('review_held');
        setMessage(response.message || 'We need to review this signup before enabling dashboard access.');
      } else {
        setMessage('Signup successful. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await verifyEmail({ email: email.trim().toLowerCase(), otp: otp.trim() });
      setMessage(response?.message || 'Verification successful! Redirecting to dashboard...');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setMessage('');
    setResending(true);

    try {
      const response = await resendVerification(email);
      setMessage(response.message || 'A new verification code has been sent.');
    } catch (err) {
      setError(err.message || 'Failed to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-12 bg-[#F7FAF7] text-[#141D1A] font-['Instrument_Sans',sans-serif] antialiased">
      <div className="w-full max-w-[460px] flex flex-col gap-6">
        {/* Header Logo */}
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

        {/* Card */}
        <section className="bg-white border border-[#D5DFDA] rounded-lg p-8 flex flex-col gap-6 shadow-[0_8px_24px_rgba(20,29,26,0.05)]">
          <header className="flex flex-col gap-1 text-center">
            <h1 className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A]">
              {step === 'verification'
                ? 'Verify your email'
                : step === 'review_held'
                ? 'Verification under review'
                : 'Create your Stravotech account'}
            </h1>
            <p className="text-sm text-[#4B5954]">
              {step === 'verification'
                ? `Enter the 6-digit code sent to ${email}`
                : step === 'review_held'
                ? 'Your registration has been queued for human inspection.'
                : 'Start protecting your signups with real-time email, IP, and domain intelligence.'}
            </p>
          </header>

          {error && (
            <div className="p-3 rounded-md bg-[#FCECEB] border border-[#BA1A1A]/20 text-[#BA1A1A] text-xs">
              {error}
            </div>
          )}

          {message && (
            <div className="p-3 rounded-md bg-[#E7F6EE] border border-[#1B7A4B]/20 text-[#1B7A4B] text-xs">
              {message}
            </div>
          )}

          {step === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 w-full">
                <span className="text-xs font-semibold text-[#141D1A]">Full name</span>
                <input
                  type="text"
                  required
                  placeholder="Marcus Chen"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1 w-full">
                <span className="text-xs font-semibold text-[#141D1A]">Work email</span>
                <input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none transition-colors"
                />
                <span className="text-[11px] text-[#4B5954] mt-0.5">
                  We’ll send a verification link to set up your organization workspace.
                </span>
              </label>

              <label className="flex flex-col gap-1 w-full">
                <span className="text-xs font-semibold text-[#141D1A]">Password</span>
                <input
                  type="password"
                  required
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none transition-colors"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.25),inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#004536] hover:-translate-y-px active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] focus-visible:ring-offset-2 transition-all font-medium text-sm disabled:opacity-60"
              >
                <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 'verification' && (
            <form onSubmit={handleVerifySubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 w-full">
                <span className="text-xs font-semibold text-[#141D1A]">Verification code</span>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-center font-['Spline_Sans_Mono',monospace] text-lg tracking-widest text-[#141D1A] focus:border-[#0F5E4B] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={loading || otp.length < 4}
                className="w-full mt-2 py-2.5 rounded-md bg-[#0F5E4B] text-white font-medium text-sm hover:bg-[#004536] disabled:opacity-60 transition-colors"
              >
                {loading ? 'Verifying...' : 'Confirm Email'}
              </button>

              <div className="flex items-center justify-between text-xs text-[#4B5954] pt-2">
                <span>Didn't receive the code?</span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="text-[#0F5E4B] font-medium hover:underline disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend code'}
                </button>
              </div>
            </form>
          )}

          {step === 'review_held' && (
            <div className="flex flex-col gap-4 text-center py-4">
              <p className="text-sm text-[#4B5954]">
                Our risk engine flagged high velocity or a proxy network during signup. A team member will inspect your domain within 24 hours.
              </p>
              <Link
                to="/login"
                className="py-2.5 rounded-md bg-[#0F5E4B] text-white text-sm font-medium hover:bg-[#004536]"
              >
                Return to Login
              </Link>
            </div>
          )}

          <div className="pt-4 border-t border-[#D5DFDA] flex items-center justify-between text-xs">
            <span className="text-[#4B5954]">Already have an account?</span>
            <Link
              to="/login"
              className="font-medium text-[#0F5E4B] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] rounded-xs"
            >
              Sign in
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center">
          <p className="font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954]">
            No credit card required · REST API ready in minutes
          </p>
        </footer>
      </div>
    </main>
  );
}
