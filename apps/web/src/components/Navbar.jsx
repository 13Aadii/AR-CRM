import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import logoUrl from '../assets/logo.svg';
import '../styles/Navbar.css';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, memberships, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <header className="navbar-header sticky top-0 z-30">
      <div className="w-full px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Brand */}
        <Link to="/" className="navbar-brand text-lg font-semibold flex items-center gap-2.5">
          <img src={logoUrl} alt="AR.CRM logo" className="w-7 h-7 rounded-lg" />
          <span>
            AR<span className="navbar-brand-dot">.</span>CRM
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-[#FAF9F6] border border-[#EDE5D8] rounded-full px-2 py-1 text-sm">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-4 py-1.5 rounded-full text-xs transition-colors ${pathname === item.to
                ? 'bg-[#292821] text-[#FAF9F6] font-medium'
                : 'text-[#292821]/75 hover:text-[#292821] hover:bg-[#EDE5D8]/40'
                }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5 text-sm">
          {user ? (
            <>
              <Link
                to={getDashboardPath(user, memberships)}
                className="h-9 inline-flex items-center px-4 rounded-full bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors border border-[#C6A15B]/30"
              >
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="h-9 inline-flex items-center px-4 rounded-full border border-[#EDE5D8] bg-white text-xs font-medium text-[#292821] hover:border-[#C6A15B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-xs font-medium text-[#292821] hover:bg-[#EDE5D8]/50 transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 rounded-full bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg border border-[#EDE5D8] text-[#292821] hover:bg-[#EDE5D8]/40 transition-colors cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
        >
          {mobileOpen ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#EDE5D8] bg-[#FAF9F6] px-6 py-5 space-y-1 text-sm">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between py-2.5 px-3 rounded-lg transition-colors ${pathname === item.to
                ? 'bg-[#EDE5D8]/50 font-medium text-[#292821]'
                : 'text-[#292821]/75 hover:bg-[#EDE5D8]/30'
                }`}
            >
              <span>{item.label}</span>
              {pathname === item.to && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
              )}
            </Link>
          ))}
          <div className="pt-4 mt-3 border-t border-[#EDE5D8] flex items-center gap-3">
            {user ? (
              <>
                <Link
                  to={getDashboardPath(user, memberships)}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-full bg-[#292821] text-[#FAF9F6] text-xs font-medium"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex-1 px-3.5 py-2.5 rounded-full border border-[#EDE5D8] text-xs text-[#292821] cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-full border border-[#EDE5D8] text-xs font-medium text-[#292821]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-5 py-2.5 rounded-full bg-[#292821] text-[#FAF9F6] text-xs font-medium"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
