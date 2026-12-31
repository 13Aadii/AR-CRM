import logoUrl from '../../assets/logo.svg';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'drivers', label: 'Drivers', icon: 'drivers' },
  { id: 'vehicles', label: 'Vehicles', icon: 'vehicles' },
  { id: 'compliance', label: 'Compliance', icon: 'compliance' },
  { id: 'safety', label: 'Safety', icon: 'safety' },
  { id: 'insurance', label: 'Insurance Bridge', icon: 'insurance' },
  { id: 'documents', label: 'Documents', icon: 'documents' },
  { id: 'reports', label: 'Reports', icon: 'reports' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

function SidebarIcon({ name, active }) {
  const cls = `w-4 h-4 shrink-0 ${active ? 'text-[#C6A15B]' : 'text-[#292821]/60'}`;
  switch (name) {
    case 'dashboard':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 13V7M12 13l3.5 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'drivers':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'vehicles':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8zM5.5 18.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM18.5 18.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'compliance':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'safety':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'insurance':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'documents':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'invites':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'reports':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21.21 15.89A10 10 0 118 2.83M22 12A10 10 0 0012 2v10z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'activity':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export default function CarrierSidebar({
  activeTab,
  onSelectTab,
  orgName = 'Atlas Freight LLC',
  portalSubtitle = 'Carrier Portal',
  navItems = NAV_ITEMS,
  isOpen = true,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#292821]/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 lg:top-16 bottom-0 left-0 z-40 shrink-0 flex flex-col justify-between bg-white border-r border-[#EDE5D8] transition-all duration-300 ease-in-out ${
          isOpen
            ? 'w-64 translate-x-0'
            : '-translate-x-full lg:translate-x-0 lg:w-20'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div
            className={`py-5 flex items-center border-b border-[#EDE5D8]/70 ${
              isOpen ? 'px-5 gap-3' : 'px-3 justify-center'
            }`}
          >
            <img
              src={logoUrl}
              alt="AR.CRM logo"
              className="w-10 h-10 rounded-xl shadow-sm shrink-0"
            />
            {isOpen && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#292821] truncate">{orgName}</p>
                <p className="text-xs text-[#292821]/60 truncate">{portalSubtitle}</p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <div key={item.id}>
                  {isOpen && item.section && (
                    <p className="px-3.5 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#292821]/45">
                      {item.section}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      if (window.innerWidth < 1024) {
                        onClose?.();
                      }
                    }}
                    className={`group relative w-full flex items-center rounded-xl text-sm transition-all duration-200 ease-out cursor-pointer ${
                      isOpen ? 'gap-3 px-3.5 py-2.5' : 'justify-center px-2 py-2.5'
                    } ${
                      active
                        ? 'bg-[#FAF9F6] text-[#292821] font-medium border border-[#C6A15B]/50 shadow-xs'
                        : 'text-[#292821]/70 hover:bg-[#FAF9F6] hover:text-[#292821]'
                    }`}
                  >
                    <SidebarIcon name={item.icon} active={active} />
                    {isOpen ? (
                      <div className="min-w-0 text-left">
                        <span className="block truncate">{item.label}</span>
                        {item.subtitle && (
                          <span className="block text-[11px] font-normal text-[#292821]/55 truncate">
                            {item.subtitle}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="hidden lg:block absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#292821] text-[#FAF9F6] text-xs font-medium whitespace-nowrap shadow-md border border-[#C6A15B]/30 opacity-0 -translate-x-1 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 ease-out z-50">
                        {item.label}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
