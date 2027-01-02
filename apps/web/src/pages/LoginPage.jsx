import { apiUrl } from '../services/api';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import CaptchaField from '../components/CaptchaField';
import '../styles/AuthPages.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acknowledgedPrivacy, setAcknowledgedPrivacy] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [, setCaptchaAnswer] = useState('');
  const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await login(email, password, captchaToken);
      navigate(getDashboardPath(data.user, data.memberships));
    } catch (err) {
      setError(err.message || 'Invalid email or password');
      setCaptchaRefreshKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not send OTP.');
        return;
      }
      setInfo(data.message || 'If an account exists, a 6-digit OTP has been sent.');
      setMode('reset');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/reset-password'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || data.issues?.[0]?.message || 'Password reset failed.');
        return;
      }
      setInfo(data.message || 'Password reset successful. You can now sign in.');
      setOtp('');
      setNewPassword('');
      setPassword('');
      setMode('login');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <main
      onMouseMove={handleMouseMove}
      className="interactive-grid-bg interactive-grid-bg--dark min-h-[calc(100vh-9rem)] flex items-center justify-center px-4 sm:px-6 py-8"
    >
      <div className="interactive-grid-dazzle" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md p-6 sm:p-8 rounded-xl border border-[#EDE5D8] bg-white shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C6A15B] font-medium mb-2">
          Welcome back
        </p>
        <h1 className="text-2xl font-light text-[#292821]">
          {mode === 'login'
            ? 'Sign in to AR-CRM'
            : mode === 'forgot'
              ? 'Reset your password'
              : 'Verify OTP & set password'}
        </h1>

        {info && (
          <div className="mt-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {info}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm text-[#292821] focus:outline-none focus:border-[#C6A15B]"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs uppercase tracking-wider text-[#292821]/70">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('forgot');
                  }}
                  className="text-xs text-[#C6A15B] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-md border border-[#EDE5D8] bg-white text-sm text-[#292821] focus:outline-none focus:border-[#C6A15B]"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-[#292821]/50 hover:text-[#292821] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.58 10.58a2 2 0 002.83 2.83M9.88 4.24A9.77 9.77 0 0112 4c5 0 9.27 3.11 11 7.5a11.8 11.8 0 01-2.56 3.82M6.53 6.53A11.77 11.77 0 001 11.5C2.73 15.89 7 19 12 19a9.77 9.77 0 004.12-.9" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-[#292821]/75 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C6A15B] cursor-pointer"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-[#292821] font-medium underline underline-offset-4">
                    Terms &amp; Conditions
                  </Link>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#292821]/75 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acknowledgedPrivacy}
                  onChange={(e) => setAcknowledgedPrivacy(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C6A15B] cursor-pointer"
                />
                <span>
                  I acknowledge the{' '}
                  <Link to="/privacy-policy" className="text-[#292821] font-medium underline underline-offset-4">
                    Privacy Policy
                  </Link>
                </span>
              </label>
            </div>

            <CaptchaField
              onChange={setCaptchaAnswer}
              onTokenChange={setCaptchaToken}
              refreshKey={captchaRefreshKey}
            />

            <button
              type="submit"
              disabled={submitting || !acceptedTerms || !acknowledgedPrivacy || !captchaToken}
              className="w-full py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm text-[#292821] focus:outline-none focus:border-[#C6A15B]"
                placeholder="you@company.com"
              />
            </div>
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-[#292821]/75 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C6A15B] cursor-pointer"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-[#292821] font-medium underline underline-offset-4">
                    Terms &amp; Conditions
                  </Link>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#292821]/75 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acknowledgedPrivacy}
                  onChange={(e) => setAcknowledgedPrivacy(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C6A15B] cursor-pointer"
                />
                <span>
                  I acknowledge the{' '}
                  <Link to="/privacy-policy" className="text-[#292821] font-medium underline underline-offset-4">
                    Privacy Policy
                  </Link>
                </span>
              </label>
            </div>

            <CaptchaField
              onChange={setCaptchaAnswer}
              onTokenChange={setCaptchaToken}
              refreshKey={captchaRefreshKey}
            />

            <button
              type="submit"
              disabled={submitting || !acceptedTerms || !acknowledgedPrivacy || !captchaToken}
              className="w-full py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Sending OTP...' : 'Send 6-Digit OTP'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfo('');
                setMode('login');
              }}
              className="w-full py-2 text-xs text-[#292821]/70 hover:text-[#292821] underline underline-offset-4 cursor-pointer"
            >
              Back to Sign in
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                6-Digit OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-center text-lg tracking-[0.4em] focus:outline-none focus:border-[#C6A15B]"
                placeholder="000000"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm text-[#292821] focus:outline-none focus:border-[#C6A15B]"
                placeholder="At least 8 chars, A-Z, 0-9, symbol"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="w-full py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Resetting...' : 'Verify OTP & Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfo('');
                setMode('login');
              }}
              className="w-full py-2 text-xs text-[#292821]/70 hover:text-[#292821] underline underline-offset-4 cursor-pointer"
            >
              Back to Sign in
            </button>
          </form>
        )}

        <p className="mt-6 text-xs text-center text-[#292821]/60">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-[#292821] underline underline-offset-4">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
