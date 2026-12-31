import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { memberships } = useAuth();
  const orgId = memberships[0]?.organizationId;
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const data = await apiFetch(`/api/orgs/${orgId}/notifications`);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, [orgId]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!orgId || !active) return;
      await load();
    })();
    return () => {
      active = false;
    };
  }, [orgId, load]);

  const markRead = async (id) => {
    if (!orgId) return;
    await apiFetch(`/api/orgs/${orgId}/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  if (!orgId) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative px-3 py-2 rounded-md border border-[#EDE5D8] text-xs text-[#292821] hover:bg-[#EDE5D8]/50 transition-colors cursor-pointer"
      >
        Alerts
        {unreadCount > 0 && (
          <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#C6A15B] text-[#FAF9F6] text-[10px] font-medium">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] shadow-lg p-3 z-50">
          <div className="flex items-center justify-between pb-2 border-b border-[#EDE5D8]">
            <span className="text-xs font-medium uppercase tracking-wider text-[#292821]/70">
              Notifications
            </span>
            <button
              onClick={() => setOpen(false)}
              className="text-xs text-[#292821]/50 hover:text-[#292821] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#EDE5D8]/60 mt-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#292821]/50">No notifications</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-medium ${n.isRead ? 'text-[#292821]/60' : 'text-[#292821]'}`}>
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <button
                        onClick={() => markRead(n.id)}
                        className="text-[10px] text-[#C6A15B] hover:underline shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-[#292821]/70">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
