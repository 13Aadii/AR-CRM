import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { API_BASE, apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CarrierSidebar from '../../components/dashboard/CarrierSidebar';
import CarrierTopbar from '../../components/dashboard/CarrierTopbar';
import GaugeCard from '../../components/dashboard/GaugeCard';
import StatCard from '../../components/dashboard/StatCard';
import SettingsSection from '../../components/dashboard/SettingsSection';
import '../../styles/Dashboard.css';

const SUPER_ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'agencies', label: 'Agencies', icon: 'vehicles' },
  { id: 'logs', label: 'Audit Logs', icon: 'activity' },
  { id: 'reports', label: 'Growth Reports', icon: 'reports' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const SUPER_ADMIN_NOTES = {
  agencies: {
    title: 'Agencies',
    subtitle: 'Manage registered carrier agencies, associated users, and active status',
  },
  logs: {
    title: 'Audit Logs',
    subtitle: 'Inspect global platform activity and security events',
  },
  reports: {
    title: 'Growth Reports',
    subtitle: 'Review 1-month, 3-month, and 1-year user & platform growth',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Configure platform oversight preferences',
  },
};

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const userName = user?.name || user?.email?.split('@')[0] || '';

  const [agencies, setAgencies] = useState([]);
  const [logs, setLogs] = useState([]);
  const [growthStats, setGrowthStats] = useState(null);
  const [growthPeriod, setGrowthPeriod] = useState('last1Month');
  const [selectedAgency, setSelectedAgency] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';
  const setActiveTab = (tab) => {
    if (tab === 'dashboard') setSearchParams({});
    else setSearchParams({ tab });
  };
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [logPage, setLogPage] = useState(1);
  const LOGS_PER_PAGE = 5;

  const load = async () => {
    try {
      const [agData, logData, growthData] = await Promise.all([
        apiFetch('/api/super-admin/agencies'),
        apiFetch('/api/super-admin/logs?days=30'),
        apiFetch('/api/super-admin/growth-stats'),
      ]);
      setAgencies(agData.agencies || []);
      setLogs(logData.logs || []);
      setGrowthStats(growthData.stats || null);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('sidebar-toggle', { detail: { open: sidebarOpen } }));
  }, [sidebarOpen]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleStatus = async (id, current) => {
    await apiFetch(`/api/super-admin/agencies/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !current }),
    });
    load();
  };

  const filteredAgencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return agencies;
    return agencies.filter(
      (a) =>
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.joinCode || '').toLowerCase().includes(q)
    );
  }, [agencies, searchQuery]);

  const totalUsers = useMemo(
    () => agencies.reduce((sum, a) => sum + (a._count?.memberships ?? 0), 0),
    [agencies]
  );

  const totalTrucks = useMemo(
    () => agencies.reduce((sum, a) => sum + (a._count?.trucks ?? 0), 0),
    [agencies]
  );

  const activeAgencyPct = useMemo(() => {
    if (agencies.length === 0) return 0;
    const activeCount = agencies.filter((a) => a.isActive).length;
    return Math.round((activeCount / agencies.length) * 100);
  }, [agencies]);

  return (
    <div className="flex bg-[#FAF9F6] text-[#292821]">
      <CarrierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        orgName="Platform"
        portalSubtitle="Super Admin"
        userName={userName}
        userRole="Super Admin"
        navItems={SUPER_ADMIN_NAV}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
        }`}
      >
        <CarrierTopbar
          orgName="Platform Oversight"
          userName={userName}
          userRole="Super Admin"
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          quickActions={[
            { id: 'agencies', label: 'View Agencies' },
            { id: 'logs', label: 'Global Audit Logs' },
            { id: 'reports', label: 'Growth Reports' },
            { id: 'settings', label: 'Portal Settings' },
          ]}
          onQuickAction={(id) => setActiveTab(id)}
          notificationCount={logs.length}
        />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4 sm:space-y-6">
          {activeTab !== 'dashboard' && SUPER_ADMIN_NOTES[activeTab] && (
            <div className="rounded-xl border border-[#EDE5D8] bg-white p-5">
              <h2 className="text-base font-semibold text-[#292821]">
                {SUPER_ADMIN_NOTES[activeTab].title}
              </h2>
              <p className="text-xs text-[#292821]/60 mt-1">
                {SUPER_ADMIN_NOTES[activeTab].subtitle}
              </p>
            </div>
          )}

          {activeTab === 'dashboard' && (
          <>
          {/* Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-[#292821] text-[#FAF9F6] p-4 sm:p-8 border border-[#C6A15B]/30 shadow-sm">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF9F6]/10 border border-[#C6A15B]/40 text-[11px] uppercase tracking-[0.18em] text-[#C6A15B] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
                  Platform Oversight Active
                </span>
                <h2 className="text-2xl sm:text-3xl font-light tracking-tight">
                  Welcome back{userName ? <>, <span className="font-medium text-white">{userName}</span></> : ''}!
                </h2>
                <p className="text-sm text-[#FAF9F6]/75 leading-relaxed">
                  Monitor carrier agencies, oversee fleet growth, review global audit logs, and
                  manage platform-wide compliance in real time.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={`${API_BASE}/api/super-admin/growth-report?days=7`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#C6A15B]/90 transition-colors"
                >
                  Download 7-Day Growth PDF
                </a>
                <a
                  href={`${API_BASE}/api/super-admin/growth-report?days=30`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#FAF9F6]/10 text-[#FAF9F6] border border-[#FAF9F6]/20 text-xs font-medium hover:bg-[#FAF9F6]/15 transition-colors"
                >
                  30-Day PDF
                </a>
              </div>
            </div>
          </section>

          {/* Gauge Cards */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <GaugeCard label="Active Agencies" value={activeAgencyPct} tone="emerald" />
            <GaugeCard label="Platform Health" value={agencies.length > 0 ? 100 : 0} tone="emerald" />
            <GaugeCard label="Audit Coverage" value={logs.length > 0 ? 100 : 0} tone="gold" />
            <GaugeCard label="Fleet Readiness" value={totalTrucks > 0 ? 100 : 0} tone="gold" />
          </section>

          {/* Stat Cards */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Total Agencies"
              value={agencies.length}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatCard
              label="Total Users"
              value={totalUsers}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatCard
              label="Total Trucks"
              value={totalTrucks}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatCard
              label="7-Day Events"
              value={logs.length}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
          </section>
          </>
          )}

          {/* Carrier Agencies Table */}
          {activeTab === 'agencies' && (
          <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                  {activeTab === 'dashboard' ? 'Platform Directory' : activeTab}
                </p>
                <h3 className="text-base font-medium text-[#292821] mt-0.5">
                  Carrier Agencies ({filteredAgencies.length})
                </h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF9F6] text-xs uppercase tracking-wider text-[#292821]/70 border-b border-[#EDE5D8]">
                  <tr>
                    <th className="px-5 py-3">Agency</th>
                    <th className="px-5 py-3">Code ID</th>
                    <th className="px-5 py-3">Users</th>
                    <th className="px-5 py-3">Trucks</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D8]">
                  {filteredAgencies.map((a) => (
                    <tr key={a.id} className="hover:bg-[#FAF9F6]/80 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-[#292821]">{a.name}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-block px-2.5 py-1 rounded-md bg-[#FAF9F6] border border-[#EDE5D8] font-mono text-xs tracking-wider text-[#292821]">
                          {a.joinCode || '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-xs font-medium text-[#292821]">
                          {a._count?.memberships ?? 0}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-xs font-medium text-[#292821]">
                          {a._count?.trucks ?? 0}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            a.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              a.isActive ? 'bg-emerald-500' : 'bg-red-500'
                            }`}
                          />
                          {a.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedAgency(a)}
                            className="px-3 py-1 rounded-lg border border-[#EDE5D8] bg-white text-xs font-medium text-[#292821] hover:border-[#C6A15B] hover:bg-[#FAF6EC] transition-colors cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            onClick={() => toggleStatus(a.id, a.isActive)}
                            className="px-3 py-1 rounded-lg border border-[#C6A15B]/40 bg-[#FAF6EC] text-xs font-medium text-[#8C6D2E] hover:bg-[#C6A15B] hover:text-white transition-colors cursor-pointer"
                          >
                            {a.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredAgencies.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#292821]/50">
                        No carrier agencies found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          )}

          {/* Global Audit Logs */}
          {activeTab === 'logs' && (
          <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                  Activity
                </p>
                <h3 className="text-base font-medium text-[#292821] mt-0.5">
                  Global Audit Logs (Last 30 Days)
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-xs font-medium text-[#292821]/70">
                {logs.length} events
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF9F6] text-xs uppercase tracking-wider text-[#292821]/70 border-b border-[#EDE5D8]">
                  <tr>
                    <th className="px-5 py-3">Event</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Agency</th>
                    <th className="px-5 py-3">IP Address</th>
                    <th className="px-5 py-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D8]">
                  {logs
                    .slice((logPage - 1) * LOGS_PER_PAGE, logPage * LOGS_PER_PAGE)
                    .map((log) => (
                      <tr key={log.id} className="hover:bg-[#FAF9F6]/80 transition-colors text-xs">
                        <td className="px-5 py-3.5">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FAF6EC] border border-[#C6A15B]/30 font-medium text-[#292821]">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[#292821]/80">
                          {log.actor?.email || 'System'}
                        </td>
                        <td className="px-5 py-3.5 text-[#292821]/70">
                          {log.organization?.name || '—'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[11px] text-[#292821]/60">
                          {log.ipAddress || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right text-[#292821]/60">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#292821]/50">
                        No audit events in the last 30 days.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {logs.length > LOGS_PER_PAGE && (
              <div className="px-5 py-3 bg-[#FAF9F6] border-t border-[#EDE5D8] flex items-center justify-between text-xs">
                <span className="text-[#292821]/60">
                  Page {logPage} of {Math.ceil(logs.length / LOGS_PER_PAGE)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={logPage === 1}
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg border border-[#EDE5D8] bg-white text-[#292821] hover:border-[#C6A15B] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={logPage >= Math.ceil(logs.length / LOGS_PER_PAGE)}
                    onClick={() =>
                      setLogPage((p) => Math.min(Math.ceil(logs.length / LOGS_PER_PAGE), p + 1))
                    }
                    className="px-3 py-1 rounded-lg border border-[#EDE5D8] bg-white text-[#292821] hover:border-[#C6A15B] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
          )}

          {activeTab === 'settings' && (
            <SettingsSection orgName="Platform Oversight" user={user} role="SUPER_ADMIN" />
          )}

          {/* Growth Reports (1 Month, 3 Months, 1 Year) */}
          {activeTab === 'reports' && (() => {
            const item = growthStats?.[growthPeriod] || {};
            const slices = [
              { label: 'Users Attached (Memberships)', value: item.newMemberships ?? 0, color: '#292821' },
              { label: 'New Registered Users', value: item.newUsers ?? 0, color: '#C6A15B' },
              { label: 'New Carrier Agencies', value: item.newAgencies ?? 0, color: '#2E7D5B' },
              { label: 'New Trucks', value: item.newTrucks ?? 0, color: '#6B7280' },
              { label: 'New Documents', value: item.newDocs ?? 0, color: '#D97706' },
            ];
            const total = slices.reduce((sum, s) => sum + s.value, 0);
            let cumulative = 0;
            const gradientStops = total > 0
              ? slices
                  .map((s) => {
                    const start = (cumulative / total) * 360;
                    cumulative += s.value;
                    const end = (cumulative / total) * 360;
                    return `${s.color} ${start}deg ${end}deg`;
                  })
                  .join(', ')
              : '#EDE5D8 0deg 360deg';

            return (
              <section className="rounded-xl border border-[#EDE5D8] bg-white p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                      Growth Analytics
                    </p>
                    <h3 className="text-base font-medium text-[#292821] mt-0.5">
                      Users &amp; Agencies Attached ({item.label || 'Past 1 Month'})
                    </h3>
                  </div>

                  <div className="inline-flex rounded-xl border border-[#EDE5D8] bg-[#FAF9F6] p-1 gap-1">
                    {[
                      { key: 'last1Month', label: 'Past 1 Month' },
                      { key: 'last3Months', label: 'Past 3 Months' },
                      { key: 'last1Year', label: 'Past 1 Year' },
                    ].map((btn) => (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => setGrowthPeriod(btn.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          growthPeriod === btn.key
                            ? 'bg-[#292821] text-[#FAF9F6]'
                            : 'text-[#292821]/70 hover:text-[#292821]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Pie Graph */}
                  <div className="flex flex-col items-center justify-center py-4">
                    <div
                      className="w-52 h-52 rounded-full border border-[#EDE5D8] shadow-inner relative flex items-center justify-center"
                      style={{ background: `conic-gradient(${gradientStops})` }}
                      role="img"
                      aria-label={`Pie chart for ${item.label || 'selected period'}`}
                    >
                      <div className="w-24 h-24 rounded-full bg-white border border-[#EDE5D8] flex flex-col items-center justify-center">
                        <span className="text-xl font-semibold text-[#292821]">{total}</span>
                        <span className="text-[10px] uppercase tracking-wider text-[#292821]/55">
                          Total Events
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Breakdown Legend */}
                  <div className="space-y-3">
                    {slices.map((s) => {
                      const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
                      return (
                        <div
                          key={s.label}
                          className="flex items-center justify-between rounded-xl border border-[#EDE5D8] bg-[#FAF9F6] px-4 py-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="font-medium text-[#292821]">{s.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#292821]">{s.value}</span>
                            <span className="text-[#292821]/50">({pct}%)</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })()}
        </main>
      </div>

      {/* Agency Users Modal */}
      {selectedAgency && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelectedAgency(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[#EDE5D8] bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EDE5D8] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                  Associated Users
                </p>
                <h3 className="text-base font-semibold text-[#292821] mt-0.5">
                  {selectedAgency.name}{' '}
                  <span className="font-mono text-xs text-[#292821]/60">
                    ({selectedAgency.joinCode || 'No Code'})
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgency(null)}
                className="rounded-lg border border-[#EDE5D8] px-2.5 py-1 text-xs text-[#292821]/70 hover:bg-[#FAF9F6] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#EDE5D8]">
              {(selectedAgency.memberships || []).map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-[#292821]">{m.user?.name || 'Unnamed User'}</p>
                    <p className="text-[#292821]/60">{m.user?.email || '—'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#EDE5D8] font-medium text-[#292821]">
                      {m.role}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded ${
                        m.user?.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {m.user?.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))}
              {(!selectedAgency.memberships || selectedAgency.memberships.length === 0) && (
                <p className="py-8 text-center text-xs text-[#292821]/50">
                  No users associated with this agency yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
