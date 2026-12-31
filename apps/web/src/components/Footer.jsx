import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoUrl from '../assets/logo.svg';
import '../styles/Footer.css';

export default function Footer() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const handler = (e) => setSidebarOpen(Boolean(e.detail?.open));
    window.addEventListener('sidebar-toggle', handler);
    return () => window.removeEventListener('sidebar-toggle', handler);
  }, []);

  const hasSidebar =
    pathname.startsWith('/dashboard/carrier-admin') ||
    pathname.startsWith('/dashboard/super-admin') ||
    pathname.startsWith('/dashboard/driver') ||
    pathname.startsWith('/dashboard/compliance');

  const linkCls =
    'footer-link py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]';

  return (
    <footer
      className={`site-footer border-t-2 border-[#C6A15B] bg-[#F4EFE6] shadow-[0_-4px_20px_rgba(41,40,33,0.04)] py-7 sm:py-6 transition-all duration-200 ${
        hasSidebar ? (sidebarOpen ? 'lg:pl-64' : 'lg:pl-20') : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6 text-xs space-y-6 sm:space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Brand */}
          <div className="lg:col-span-4 pb-5 lg:pb-0 border-b lg:border-b-0 border-[#EDE5D8] space-y-2.5 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2.5">
              <img src={logoUrl} alt="AR.CRM logo" className="w-7 h-7 sm:w-6 sm:h-6 rounded-lg sm:rounded-md shadow-xs" />
              <span className="font-semibold tracking-tight text-base sm:text-sm text-[#292821]">
                AR<span className="text-[#C6A15B]">.</span>CRM
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#292821]/70 max-w-xs mx-auto lg:mx-0">
              Fleet &amp; Compliance Management Platform
            </p>
          </div>

          {/* 4 Link Groups: 2-col on mobile, 4-col on desktop */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-6 sm:gap-5 text-left">
            <div className="space-y-2.5 min-w-0 bg-white/45 sm:bg-transparent p-3.5 sm:p-0 rounded-xl sm:rounded-none border border-[#EDE5D8]/80 sm:border-0">
              <p className="inline-block px-2 py-0.5 rounded bg-[#EDE5D8]/80 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#292821]">
                Platform
              </p>
              <nav className="flex flex-col gap-1">
                <Link to="/" className={`${linkCls} py-1.5 sm:py-1`}>Home</Link>
                <Link to="/about" className={`${linkCls} py-1.5 sm:py-1`}>About Us</Link>
                <Link to="/contact" className={`${linkCls} py-1.5 sm:py-1`}>Contact</Link>
              </nav>
            </div>

            <div className="space-y-2.5 min-w-0 bg-white/45 sm:bg-transparent p-3.5 sm:p-0 rounded-xl sm:rounded-none border border-[#EDE5D8]/80 sm:border-0">
              <p className="inline-block px-2 py-0.5 rounded bg-[#EDE5D8]/80 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#292821]">
                Account
              </p>
              <nav className="flex flex-col gap-1">
                <Link to="/login" className={`${linkCls} py-1.5 sm:py-1`}>Sign In</Link>
                <Link to="/register" className={`${linkCls} py-1.5 sm:py-1`}>Register</Link>
              </nav>
            </div>

            <div className="space-y-2.5 min-w-0 bg-white/45 sm:bg-transparent p-3.5 sm:p-0 rounded-xl sm:rounded-none border border-[#EDE5D8]/80 sm:border-0">
              <p className="inline-block px-2 py-0.5 rounded bg-[#EDE5D8]/80 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#292821]">
                Legal
              </p>
              <nav className="flex flex-col gap-1">
                <Link to="/terms" className={`${linkCls} py-1.5 sm:py-1`}>Terms &amp; Conditions</Link>
                <Link to="/privacy-policy" className={`${linkCls} py-1.5 sm:py-1`}>Privacy Policy</Link>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-settings'))}
                  className={`${linkCls} py-1.5 sm:py-1 text-left cursor-pointer`}
                >
                  Cookie Settings
                </button>
              </nav>
            </div>

            <div className="space-y-2.5 min-w-0 bg-white/45 sm:bg-transparent p-3.5 sm:p-0 rounded-xl sm:rounded-none border border-[#EDE5D8]/80 sm:border-0">
              <p className="inline-block px-2 py-0.5 rounded bg-[#EDE5D8]/80 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#292821]">
                Connect
              </p>
              <div className="flex md:flex-col items-start gap-2.5 pt-0.5">
                {/* Mobile Mail App */}
                <a
                  href="mailto:arcrm990@gmail.com"
                  aria-label="Email AR.CRM"
                  title="arcrm990@gmail.com"
                  className="sm:hidden w-10 h-10 rounded-lg border border-[#EDE5D8] bg-white flex items-center justify-center text-[#292821]/80 hover:text-[#C6A15B] hover:border-[#C6A15B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="M22 6l-10 7L2 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
                {/* Desktop Gmail Compose */}
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=arcrm990@gmail.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Email AR.CRM"
                  title="arcrm990@gmail.com"
                  className="hidden sm:inline-flex min-h-[36px] items-center gap-2 text-[#292821]/80 hover:text-[#C6A15B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded transition-colors min-w-0"
                >
                  <span className="w-8 h-8 rounded-lg border border-[#EDE5D8] bg-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="M22 6l-10 7L2 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="hidden md:inline truncate">arcrm990@gmail.com</span>
                </a>
                <a
                  href="https://www.instagram.com/arcrm2026/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="AR.CRM on Instagram"
                  title="@arcrm2026"
                  className="inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-2 text-[#292821]/80 hover:text-[#C6A15B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded transition-colors min-w-0"
                >
                  <span className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#EDE5D8] bg-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                  <span className="hidden md:inline truncate">@arcrm2026</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Copyright */}
        <div className="pt-4 border-t border-[#EDE5D8] text-center text-[#292821]/55">
          &copy; {new Date().getFullYear()} AR.CRM. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
