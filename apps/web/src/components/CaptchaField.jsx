import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const TURNSTILE_CDN_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '3x00000000000000000000FF';

export default function CaptchaField({
  onChange,
  onTokenChange,
  refreshKey = 0,
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [loading, setLoading] = useState(!window.turnstile);

  useEffect(() => {
    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }

      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: 'light',
        callback: (token) => {
          onTokenChange?.(token);
          onChange?.(token);
        },
        'expired-callback': () => {
          onTokenChange?.('');
          onChange?.('');
        },
        'error-callback': () => {
          onTokenChange?.('');
          onChange?.('');
        },
      });
      setLoading(false);
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID);
      if (!script) {
        script = document.createElement('script');
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = TURNSTILE_CDN_URL;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', renderWidget);
      return () => {
        cancelled = true;
        script.removeEventListener('load', renderWidget);
        if (widgetIdRef.current !== null && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (refreshKey > 0 && widgetIdRef.current !== null && window.turnstile) {
      onTokenChange?.('');
      onChange?.('');
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore
      }
    }
  }, [refreshKey]);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C594D]">
        Security Verification
      </label>
      <div className="relative min-h-[65px]">
        {loading && (
          <div className="flex h-[65px] items-center gap-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] px-3.5 text-xs text-[#292821]/60">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#C6A15B] border-t-transparent" />
            Loading CAPTCHA...
          </div>
        )}
        <div ref={containerRef} className={loading ? 'hidden' : 'min-h-[65px]'} />
      </div>
    </div>
  );
}
