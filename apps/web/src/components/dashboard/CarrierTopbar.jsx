import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function CarrierTopbar({
  userName = '',
  userRole = 'Carrier Admin',
  onToggleSidebar,
  notifications: propNotifications = null,
}) {
  const { user, memberships } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const fetchNotifications = async () => {
    if (Array.isArray(propNotifications)) {
      setItems(propNotifications);
      return;
    }

    setLoadingNotifs(true);
    try {
      if (user?.isSuperAdmin) {
        const res = await apiFetch('/api/super-admin/logs?days=7');
        const logs = (res?.logs || []).slice(0, 6).map((l) => ({
          id: l.id,
          title: l.action,
          message: l.actor?.email ? `By ${l.actor.email}` : 'System event',
          createdAt: l.createdAt,
        }));
        setItems(logs);
      } else if (memberships?.[0]?.organizationId) {
        const orgId = memberships[0].organizationId;
        const res = await apiFetch(`/api/orgs/${orgId}/notifications`);
        setItems((res?.notifications || []).filter((n) => !n.isRead).slice(0, 8));
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (user && active) {
        await fetchNotifications();
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.isSuperAdmin, memberships?.[0]?.organizationId]);

  const handleToggleNotifs = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (next) {
      await fetchNotifications();
    }
  };

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleMarkAllRead = async () => {
    const orgId = memberships?.[0]?.organizationId;
    setItems([]);
    if (!user?.isSuperAdmin && orgId) {
      await apiFetch(`/api/orgs/${orgId}/notifications/read-all`, { method: 'POST' }).catch(() => {});
    }
  };

  return (
    <header className="sticky top-16 z-20 bg-white/95 backdrop-blur border-b border-[#EDE5D8] px-3 sm:px-6 py-2.5 sm:py-3.5">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Hamburger */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 lg:p-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer text-xs font-medium"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
            <span className="lg:hidden">Menu</span>
          </button>
        </div>

        {/* Right: Notifications, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={handleToggleNotifs}
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {items.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C6A15B] text-[#292821] text-[10px] font-semibold flex items-center justify-center">
                  {items.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                data-lenis-prevent
                className="fixed right-3 top-28 sm:top-auto sm:absolute sm:right-0 sm:mt-2 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white border border-[#EDE5D8] shadow-lg py-2 z-30"
              >
                <div className="px-4 py-2 border-b border-[#EDE5D8] flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#292821]">Notifications</p>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-medium text-[#C6A15B] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-52 sm:max-h-72 overflow-y-auto overscroll-contain touch-pan-y divide-y divide-[#EDE5D8]">
                  {loadingNotifs ? (
                    <p className="px-4 py-6 text-center text-xs text-[#292821]/55">Loading...</p>
                  ) : items.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[#292821]/55">
                      No new notifications.
                    </p>
                  ) : (
                    items.map((n) => (
                      <div key={n.id} className="px-4 py-2.5 hover:bg-[#FAF9F6] transition-colors">
                        <p className="text-xs font-medium text-[#292821]">{n.title || 'Notification'}</p>
                        {n.message && (
                          <p className="text-[11px] text-[#292821]/65 mt-0.5">{n.message}</p>
                        )}
                        {n.createdAt && (
                          <p className="text-[10px] text-[#292821]/45 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] hover:border-[#C6A15B] transition-colors cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-[#292821] text-[#FAF9F6] text-[11px] font-semibold flex items-center justify-center">
                {initials}
              </span>
              <span className="hidden md:inline text-xs font-medium text-[#292821]">{userName}</span>
              <svg className="w-3.5 h-3.5 text-[#292821]/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl bg-white border border-[#EDE5D8] shadow-lg py-1.5 z-30">
                <div className="px-3.5 py-2 border-b border-[#EDE5D8]/70">
                  <p className="text-xs font-medium text-[#292821]">{userName}</p>
                  <p className="text-[11px] text-[#292821]/60">{userRole}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#292821] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  Portal Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
