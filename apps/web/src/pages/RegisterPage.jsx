import { apiUrl } from '../services/api';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CaptchaField from '../components/CaptchaField';
import '../styles/AuthPages.css';

const USER_TYPES = [
  { value: 'CARRIER_ADMIN', label: 'Carrier Admin (Agency Owner)' },
  { value: 'COMPLIANCE_MANAGER', label: 'Compliance Manager' },
  { value: 'DRIVER', label: 'Driver' },
];

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    userType: 'CARRIER_ADMIN',
    agencyName: '',
    agencyCode: '',
    extraAgencyCodes: [],
  });
  const navigate = useNavigate();
  const [step, setStep] = useState('register'); // 'register' | 'verify' | 'done'
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSendCount, setOtpSendCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acknowledgedPrivacy, setAcknowledgedPrivacy] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const roleRef = useRef(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [, setCaptchaAnswer] = useState('');
  const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);

  const maskEmail = (raw) => {
    const [local = '', domain = ''] = String(raw || '').split('@');
    if (!domain) return raw;
    const visible = local.slice(0, 2);
    return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown > 0]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (roleRef.current && !roleRef.current.contains(e.target)) {
        setRoleOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRoleKeyDown = (e) => {
    const currentIndex = USER_TYPES.findIndex((t) => t.value === form.userType);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!roleOpen) setRoleOpen(true);
      else setForm((prev) => ({ ...prev, userType: USER_TYPES[(currentIndex + 1) % USER_TYPES.length].value }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!roleOpen) setRoleOpen(true);
      else {
        setForm((prev) => ({
          ...prev,
          userType: USER_TYPES[(currentIndex - 1 + USER_TYPES.length) % USER_TYPES.length].value,
        }));
      }
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setRoleOpen(false);
    }
  };

  const validatePassword = (pw) => {
    if (pw.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Z]/.test(pw)) return 'Password must include at least one uppercase letter.';
    if (!/[a-z]/.test(pw)) return 'Password must include at least one lowercase letter.';
    if (!/[0-9]/.test(pw)) return 'Password must include at least one number.';
    if (!/[^A-Za-z0-9]/.test(pw)) return 'Password must include at least one symbol (e.g. !@#$%^&*).';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const pwError = validatePassword(form.password);
    if (pwError) {
      setError(pwError);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        acceptedTerms,
        acknowledgedPrivacy,
        marketingConsent,
        captchaToken,
        agencyName: form.userType === 'CARRIER_ADMIN' ? form.agencyName : undefined,
        agencyCode: form.userType !== 'CARRIER_ADMIN' ? form.agencyCode.trim().toUpperCase() : undefined,
        extraAgencyCodes:
          form.userType === 'DRIVER' || form.userType === 'COMPLIANCE_MANAGER'
            ? form.extraAgencyCodes.map((a) => a.trim().toUpperCase()).filter(Boolean)
            : undefined,
      };
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || data.message || data.issues?.[0]?.message || 'Registration failed.');
        setCaptchaRefreshKey((k) => k + 1);
        return;
      }
      if (data.emailSent === false) {
        setError(
          data.message ||
            'Account created, but we could not deliver the verification email. Please retry sending the code.'
        );
        setResendCooldown(0);
      } else {
        setInfo(data.message || `We sent a 6-digit OTP to ${maskEmail(form.email)}.`);
        setResendCooldown(data.cooldownSeconds || 60);
      }
      setOtpSendCount(1);
      setStep('verify');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/verify-otp'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed.');
        return;
      }
      setStep('done');
      setTimeout(() => navigate('/login'), 1500);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || otpSendCount >= 3) return;
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/resend-otp'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 429 && data.retryAfterSeconds) {
          setResendCooldown(data.retryAfterSeconds);
        }
        setError(data.error || 'Could not resend OTP.');
        return;
      }
      setOtpSendCount((c) => c + 1);
      setResendCooldown(data.cooldownSeconds || 60);
      setInfo(data.message || `A new OTP has been sent to ${maskEmail(form.email)}.`);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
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
      className="interactive-grid-bg interactive-grid-bg--dark flex items-start justify-center px-4 sm:px-6 py-4 md:py-10"
    >
      <div className="interactive-grid-dazzle" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md p-6 sm:p-8 rounded-xl border border-[#EDE5D8] bg-white shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C6A15B] font-medium mb-2">
          Register
        </p>
        <h1 className="text-2xl font-light text-[#292821]">
          {step === 'verify' ? 'Verify your email' : 'Create your account'}
        </h1>

        {error && (
          <div className="mt-4 p-3 rounded-md border border-red-200 bg-red-50 text-xs text-red-700">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 p-3 rounded-md border border-[#C6A15B]/40 bg-[#EDE5D8]/40 text-xs text-[#292821]">
            {info}
          </div>
        )}

        {step === 'done' ? (
          <div className="mt-6 p-4 rounded-md border border-emerald-200 bg-emerald-50 text-sm text-emerald-900">
            Email verified! Redirecting you to sign in…
          </div>
        ) : step === 'verify' ? (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <p className="text-sm text-[#292821]/75">
              Enter the 6-digit verification code sent to <strong>{form.email}</strong>.
            </p>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Verification Code (OTP)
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
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Verifying…' : 'Verify & Continue'}
            </button>
            <button
              type="button"
              disabled={loading || resendCooldown > 0 || otpSendCount >= 3}
              onClick={handleResendOtp}
              className="w-full py-2 text-xs text-[#292821]/70 hover:text-[#292821] disabled:opacity-50 disabled:cursor-not-allowed underline underline-offset-4 cursor-pointer"
            >
              {otpSendCount >= 3
                ? 'Maximum OTP limit (3) reached'
                : resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : `Resend OTP (${3 - otpSendCount} left)`}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm focus:outline-none focus:border-[#C6A15B]"
                placeholder="Alex Morgan"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Account Type
              </label>
              <div ref={roleRef} onKeyDown={handleRoleKeyDown} className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={roleOpen}
                  onClick={() => setRoleOpen((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDE5D8] bg-white text-sm text-[#292821] flex items-center justify-between hover:border-[#C6A15B]/70 focus:outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/15 transition-all cursor-pointer"
                >
                  <span>{USER_TYPES.find((t) => t.value === form.userType)?.label}</span>
                  <svg
                    className={`w-4 h-4 text-[#C6A15B] transition-transform duration-200 ${roleOpen ? 'rotate-180' : ''
                      }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {roleOpen && (
                  <div className="absolute left-0 right-0 mt-2 rounded-xl border border-[#EDE5D8] bg-white shadow-lg py-1.5 z-30">
                    {USER_TYPES.map((t) => {
                      const active = form.userType === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => {
                            setForm({ ...form, userType: t.value });
                            setRoleOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-sm transition-colors cursor-pointer flex items-center justify-between ${active
                            ? 'bg-[#FAF9F6] text-[#292821] font-medium'
                            : 'text-[#292821]/75 hover:bg-[#FAF9F6] hover:text-[#292821]'
                            }`}
                        >
                          <span>{t.label}</span>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {form.userType === 'CARRIER_ADMIN' ? (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                  Carrier Agency Name
                </label>
                <input
                  type="text"
                  required
                  value={form.agencyName}
                  onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm focus:outline-none focus:border-[#C6A15B]"
                  placeholder="e.g. Atlas Freight LLC"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                    Carrier Agency Code
                  </label>
                  <input
                    type="text"
                    required
                    value={form.agencyCode}
                    onChange={(e) => setForm({ ...form, agencyCode: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm tracking-wider focus:outline-none focus:border-[#C6A15B]"
                    placeholder="e.g. AR-9F3A12B4C8E1"
                  />
                </div>

                <div className="space-y-2">
                  {(form.extraAgencyCodes || []).map((code, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={code}
                        onChange={(e) => {
                          const next = [...form.extraAgencyCodes];
                          next[idx] = e.target.value.toUpperCase();
                          setForm({ ...form, extraAgencyCodes: next });
                        }}
                        className="flex-1 px-3.5 py-2 rounded-md border border-[#EDE5D8] bg-white text-sm tracking-wider focus:outline-none focus:border-[#C6A15B]"
                        placeholder={`Additional Agency Code #${idx + 2} (optional)`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = form.extraAgencyCodes.filter((_, i) => i !== idx);
                          setForm({ ...form, extraAgencyCodes: next });
                        }}
                        className="px-2.5 py-2 rounded-md border border-[#EDE5D8] text-xs text-[#292821]/70 hover:text-red-600 hover:border-red-200 cursor-pointer"
                        aria-label="Remove agency code"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, extraAgencyCodes: [...(form.extraAgencyCodes || []), ''] })
                    }
                    className="text-xs font-medium text-[#C6A15B] hover:underline cursor-pointer"
                  >
                    + Add another agency code (optional)
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-sm focus:outline-none focus:border-[#C6A15B]"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-md border border-[#EDE5D8] bg-white text-sm focus:outline-none focus:border-[#C6A15B]"
                  placeholder="Enter Password"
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

              <label className="flex items-start gap-2.5 text-xs text-[#292821]/65 cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C6A15B] cursor-pointer"
                />
                <span>
                  I agree to receive optional product updates &amp; notifications (optional)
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
              disabled={loading || !acceptedTerms || !acknowledgedPrivacy || !captchaToken}
              className="w-full py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Sending OTP…' : 'Create account'}
            </button>
          </form>
        )}

        <p className="mt-6 text-xs text-center text-[#292821]/60">
          Already have an account?{' '}
          <Link to="/login" className="text-[#292821] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
