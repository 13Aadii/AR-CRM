import { apiUrl } from '../services/api';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'arcrm_cookie_consent';
const POLICY_VERSION = '1.0';

function getOrCreateSessionId() {
  let id = localStorage.getItem('arcrm_consent_session');
  if (!id) {
    id = `anon-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('arcrm_consent_session', id);
  }
  return id;
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(() => !localStorage.getItem(STORAGE_KEY));
  const [customizing, setCustomizing] = useState(false);
  const [prefs, setPrefs] = useState({
    necessary: true,
    preferences: false,
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    const openHandler = () => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.categories) setPrefs({ ...parsed.categories, necessary: true });
        } catch {
          // ignore
        }
      }
      setCustomizing(true);
      setVisible(true);
    };
    window.addEventListener('open-cookie-settings', openHandler);
    return () => window.removeEventListener('open-cookie-settings', openHandler);
  }, []);

  const saveConsent = async (categories) => {
    const payload = {
      sessionId: getOrCreateSessionId(),
      categories: { ...categories, necessary: true },
      policyVersion: POLICY_VERSION,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setVisible(false);
    setCustomizing(false);

    fetch(apiUrl('/api/cookie-consent'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => { });
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie & Privacy Preferences"
      className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#EDE5D8] bg-white p-5 shadow-xl text-[#292821] space-y-3.5"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C6A15B]">
          Cookie &amp; Privacy Preferences
        </p>
        <p className="text-xs text-[#292821]/75 leading-relaxed">
          We use strictly necessary cookies for authentication and security. Optional cookies
          remain off unless you accept them. Read our{' '}
          <Link to="/privacy-policy" className="text-[#292821] font-medium underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      {customizing && (
        <div className="space-y-2 pt-2 border-t border-[#EDE5D8] text-xs">
          {[
            { key: 'necessary', label: 'Strictly Necessary', locked: true },
            { key: 'preferences', label: 'Preferences / Functional', locked: false },
            { key: 'analytics', label: 'Analytics / Performance', locked: false },
            { key: 'marketing', label: 'Marketing / Advertising', locked: false },
          ].map((cat) => (
            <label key={cat.key} className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[#292821]/85">
                {cat.label} {cat.locked && <span className="text-[10px] text-[#292821]/50">(Always active)</span>}
              </span>
              <input
                type="checkbox"
                checked={prefs[cat.key]}
                disabled={cat.locked}
                onChange={() =>
                  !cat.locked && setPrefs((p) => ({ ...p, [cat.key]: !p[cat.key] }))
                }
                className="w-4 h-4 accent-[#C6A15B] cursor-pointer disabled:opacity-60"
              />
            </label>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 pt-1">
        <button
          type="button"
          onClick={() =>
            saveConsent({ necessary: true, preferences: false, analytics: false, marketing: false })
          }
          className="py-2 px-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821] text-xs font-medium hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          Reject All
        </button>
        <button
          type="button"
          onClick={() =>
            customizing ? saveConsent(prefs) : setCustomizing(true)
          }
          className="py-2 px-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821] text-xs font-medium hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          {customizing ? 'Save' : 'Customize'}
        </button>
        <button
          type="button"
          onClick={() =>
            saveConsent({ necessary: true, preferences: true, analytics: true, marketing: true })
          }
          className="py-2 px-2 rounded-lg border border-[#292821] bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
