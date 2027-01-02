import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE } from '../services/api';

export default function CaptchaField({
  onChange,
  onTokenChange,
  refreshKey = 0,
}) {
  const [challengeId, setChallengeId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const inFlightRef = useRef(false);

  const emitToken = useCallback(
    (id, val, remaining) => {
      const trimmed = String(val || '').trim();
      const token = id && trimmed && remaining > 0 ? `${id}:${trimmed}` : '';
      onTokenChange?.(token);
      onChange?.(token);
    },
    [onChange, onTokenChange]
  );

  const fetchChallenge = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    setFetchError('');
    setAnswer('');
    emitToken('', '', 0);

    try {
      const res = await fetch(`${API_BASE}/api/auth/captcha`, {
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.challengeId || !data.question) {
        throw new Error(data.error || 'Could not load security challenge.');
      }
      setChallengeId(data.challengeId);
      setQuestion(data.question);
      setSecondsLeft(Number(data.expiresInSeconds || 120));
    } catch (err) {
      setChallengeId('');
      setQuestion('');
      setSecondsLeft(0);
      setFetchError(err.message || 'Could not load security challenge.');
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }, [emitToken]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchChallenge();
    })();
    return () => {
      active = false;
    };
  }, [fetchChallenge, refreshKey]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          emitToken('', '', 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, emitToken]);

  const handleAnswerChange = (e) => {
    const val = e.target.value;
    setAnswer(val);
    emitToken(challengeId, val, secondsLeft);
  };

  const expired = !loading && !fetchError && challengeId && secondsLeft <= 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="maths-captcha-input"
          className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C594D]"
        >
          Security Verification
        </label>
        {!loading && !fetchError && (
          <span className={`text-[11px] ${expired ? 'text-rose-600 font-medium' : 'text-[#292821]/55'}`}>
            {expired ? 'Expired' : `${secondsLeft}s`}
          </span>
        )}
      </div>

      <div className="rounded-xl border border-[#EDE5D8] bg-[#FAF9F6] p-3 space-y-2.5">
        {loading ? (
          <div className="flex items-center gap-2 py-1.5 text-xs text-[#292821]/60">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#C6A15B] border-t-transparent" />
            Loading security question...
          </div>
        ) : fetchError ? (
          <div className="flex items-center justify-between gap-2 text-xs text-rose-600">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={fetchChallenge}
              className="px-2.5 py-1 rounded-lg border border-[#EDE5D8] bg-white text-[#292821] font-medium hover:border-[#C6A15B] cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div
              aria-live="polite"
              className="px-3 py-2 rounded-lg bg-white border border-[#EDE5D8] text-sm font-semibold tracking-wide text-[#292821] select-none shrink-0"
            >
              {question}
            </div>
            <input
              id="maths-captcha-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Answer"
              value={answer}
              onChange={handleAnswerChange}
              disabled={expired}
              className="w-full min-w-0 px-3 py-2 rounded-lg bg-white border border-[#EDE5D8] text-sm text-[#292821] focus:outline-none focus:border-[#C6A15B] disabled:opacity-60"
            />
            <button
              type="button"
              onClick={fetchChallenge}
              aria-label="Refresh security question"
              title="New question"
              className="p-2 rounded-lg border border-[#EDE5D8] bg-white text-[#292821]/75 hover:text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer shrink-0"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 12a9 9 0 11-2.64-6.36" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
