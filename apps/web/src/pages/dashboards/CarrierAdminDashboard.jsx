import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CarrierSidebar from '../../components/dashboard/CarrierSidebar';
import CarrierTopbar from '../../components/dashboard/CarrierTopbar';
import GaugeCard from '../../components/dashboard/GaugeCard';
import StatCard from '../../components/dashboard/StatCard';
import DriversSection from '../../components/dashboard/DriversSection';
import VehiclesSection from '../../components/dashboard/VehiclesSection';
import ComplianceSection from '../../components/dashboard/ComplianceSection';
import SafetySection from '../../components/dashboard/SafetySection';
import InsuranceBridgeSection from '../../components/dashboard/InsuranceBridgeSection';
import DocumentsSection from '../../components/dashboard/DocumentsSection';
import ReportsSection from '../../components/dashboard/ReportsSection';
import SettingsSection from '../../components/dashboard/SettingsSection';
import '../../styles/Dashboard.css';

const TAB_NOTES = {
  drivers: {
    title: 'Drivers',
    subtitle: 'View and manage active drivers, safety scores, and compliance status for your agency',
  },
  vehicles: {
    title: 'Vehicles',
    subtitle: 'Inspect fleet units, registration timelines, and vehicle health scores',
  },
  compliance: {
    title: 'Compliance',
    subtitle: 'Monitor expiring credentials, active alerts, and insurance readiness',
  },
  safety: {
    title: 'Safety',
    subtitle: 'Review driver safety scores, violation patterns, and coaching queues',
  },
  insurance: {
    title: 'Insurance Bridge',
    subtitle: 'Coordinate with brokers and track active policy coverages',
  },
  documents: {
    title: 'Documents',
    subtitle: 'Browse and filter uploaded compliance, safety, and insurance files',
  },
  reports: {
    title: 'Reports & Exports',
    subtitle: 'Export agency driver and fleet records and review recent audit activity',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Manage organization details, notification preferences, and OTP-verified security',
  },
};

export default function CarrierAdminDashboard() {
  const { user, memberships } = useAuth();
  const orgId = memberships[0]?.organizationId;
  const orgName = memberships[0]?.organization?.name || '';
  const orgJoinCode = memberships[0]?.organization?.joinCode || '';
  const userName = user?.name || user?.email?.split('@')[0] || '';

  const [trucks, setTrucks] = useState([]);
  const [members, setMembers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [documents, setDocuments] = useState([]);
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

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('sidebar-toggle', { detail: { open: sidebarOpen } }));
  }, [sidebarOpen]);

  useEffect(() => {
    if (!orgId) return;
    Promise.all([
      apiFetch(`/api/orgs/${orgId}/trucks`),
      apiFetch(`/api/orgs/${orgId}/members`),
      apiFetch(`/api/orgs/${orgId}/logs`),
      apiFetch(`/api/orgs/${orgId}/compliance/documents`),
    ])
      .then(([t, m, l, d]) => {
        setTrucks(t.trucks || []);
        setMembers(m.members || []);
        setLogs(l.logs || []);
        setDocuments(d.documents || []);
      })
      .catch(() => {});
  }, [orgId]);

  const driverCount = useMemo(
    () => members.filter((m) => String(m.role || '').toUpperCase() === 'DRIVER').length,
    [members]
  );

  const filteredTrucks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trucks;
    return trucks.filter(
      (t) =>
        String(t.unitNumber || '').toLowerCase().includes(q) ||
        String(t.make || '').toLowerCase().includes(q) ||
        String(t.model || '').toLowerCase().includes(q) ||
        String(t.vin || '').toLowerCase().includes(q)
    );
  }, [trucks, searchQuery]);

  const handleQuickAction = (actionId) => {
    if (actionId === 'add-driver') setActiveTab('drivers');
    else if (actionId === 'add-vehicle') setActiveTab('vehicles');
    else if (actionId === 'compliance-report') setActiveTab('reports');
    else if (actionId === 'settings') setActiveTab('settings');
  };

  return (
    <div className="flex bg-[#FAF9F6] text-[#292821]">
      <CarrierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        orgName={orgName}
        userName={userName}
        userRole="Carrier Admin"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
        }`}
      >
        <CarrierTopbar
          orgName={orgName}
          userName={userName}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onQuickAction={handleQuickAction}
          notificationCount={logs.length}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab !== 'dashboard' && TAB_NOTES[activeTab] && (
            <div className="rounded-xl border border-[#EDE5D8] bg-white p-5">
              <h2 className="text-base font-semibold text-[#292821]">
                {TAB_NOTES[activeTab].title}
              </h2>
              <p className="text-xs text-[#292821]/60 mt-1">
                {TAB_NOTES[activeTab].subtitle}
              </p>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <>
              {orgJoinCode && (
                <div className="rounded-xl border border-[#C6A15B]/50 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-semibold">
                        Private Agency Join Code
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#292821] text-[#FAF9F6] font-mono text-xs font-semibold tracking-widest">
                        {orgJoinCode}
                      </span>
                    </div>
                    <p className="text-xs text-[#292821]/70">
                      <strong>Sensitive:</strong> Keep this 7-character code private. Share it only
                      with your verified Drivers and Compliance Managers to enter during registration.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(orgJoinCode)}
                    className="shrink-0 px-3.5 py-2 rounded-lg bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer border border-[#C6A15B]/30"
                  >
                    Copy Code
                  </button>
                </div>
              )}

              {/* Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-[#292821] text-[#FAF9F6] p-6 sm:p-8 border border-[#C6A15B]/30 shadow-sm">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF9F6]/10 border border-[#C6A15B]/40 text-[11px] uppercase tracking-[0.18em] text-[#C6A15B] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
                  Carrier Console Active
                </span>
                <h2 className="text-2xl sm:text-3xl font-light tracking-tight">
                  Welcome back, <span className="font-medium text-white">{userName}</span>!
                </h2>
                <p className="text-sm text-[#FAF9F6]/75 leading-relaxed">
                  Manage your fleet&apos;s compliance status, track driver safety ratings, monitor
                  vehicle inspections, and align insurance schedules in real time.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('vehicles')}
                  className="px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#C6A15B]/90 transition-colors cursor-pointer"
                >
                  + Add Vehicle
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="px-4 py-2.5 rounded-xl bg-[#FAF9F6]/10 text-[#FAF9F6] border border-[#FAF9F6]/20 text-xs font-medium hover:bg-[#FAF9F6]/15 transition-colors cursor-pointer"
                >
                  Compliance Report
                </button>
              </div>
            </div>
          </section>

          {/* Gauge Cards */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <GaugeCard label="Carrier Health" value={0} tone="emerald" />
            <GaugeCard label="Compliance" value={0} tone="gold" />
            <GaugeCard label="Safety" value={0} tone="gold" />
            <GaugeCard label="Insurance Readiness" value={0} tone="emerald" />
          </section>

          {/* Stat Cards */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Total Drivers"
              value={driverCount}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatCard
              label="Total Vehicles"
              value={trucks.length}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatCard
              label="Open Tasks"
              value={logs.length}
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
              <StatCard
                label="Expiring 7 Days"
                value={0}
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

          {/* Active Section */}
          {activeTab === 'drivers' ? (
            <DriversSection
              members={members}
              documents={documents}
              orgId={orgId}
              searchQuery={searchQuery}
              onAddDriver={() => setActiveTab('invites')}
            />
          ) : activeTab === 'vehicles' ? (
            <VehiclesSection
              trucks={trucks}
              members={members}
              orgId={orgId}
              searchQuery={searchQuery}
              onRefresh={() => {
                apiFetch(`/api/orgs/${orgId}/trucks`)
                  .then((t) => setTrucks(t.trucks || []))
                  .catch(() => {});
              }}
            />
          ) : activeTab === 'compliance' ? (
            <ComplianceSection
              members={members}
              trucks={trucks}
              orgId={orgId}
              onOpenInsuranceBridge={() => setActiveTab('insurance')}
            />
          ) : activeTab === 'safety' ? (
            <SafetySection members={members} orgId={orgId} />
          ) : activeTab === 'insurance' ? (
            <InsuranceBridgeSection
              onInviteAgent={() => setActiveTab('invites')}
              onUploadPolicy={() => setActiveTab('documents')}
            />
          ) : activeTab === 'documents' ? (
            <DocumentsSection documents={documents} orgId={orgId} searchQuery={searchQuery} />
          ) : activeTab === 'reports' ? (
            <ReportsSection members={members} trucks={trucks} logs={logs} />
          ) : activeTab === 'settings' ? (
            <SettingsSection orgName={orgName} orgId={orgId} user={user} />
          ) : (
            <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden shadow-xs">
              <div className="px-4 sm:px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between bg-[#FAF9F6]/50">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-semibold">
                    {activeTab === 'dashboard' ? 'Fleet Overview' : activeTab}
                  </p>
                  <h3 className="text-base font-semibold text-[#292821] mt-0.5">
                    {activeTab === 'dashboard' ? 'Active Units & Vehicles' : `${activeTab} Workspace`}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#EDE5D8]/60 text-[11px] font-medium text-[#292821]/75">
                  {filteredTrucks.length} {filteredTrucks.length === 1 ? 'unit' : 'units'}
                </span>
              </div>

              <div className="divide-y divide-[#EDE5D8]">
                {filteredTrucks.map((t) => {
                  const isActive = String(t.status || '').toUpperCase() === 'ACTIVE';
                  return (
                    <div
                      key={t.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-sm hover:bg-[#FAF9F6]/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] flex items-center justify-center text-[#C6A15B] shrink-0">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx="5.5" cy="18.5" r="2.5" />
                            <circle cx="18.5" cy="18.5" r="2.5" />
                          </svg>
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-1.5">
                            <span className="font-semibold text-[#292821]">Unit #{t.unitNumber}</span>
                            <span className="text-xs text-[#292821]/65 truncate">
                              {t.year} {t.make} {t.model}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-[#292821]/50 truncate mt-0.5">
                            VIN {t.vin}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-[#EDE5D8]/70 text-[#292821] border border-[#EDE5D8]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-emerald-500' : 'bg-[#292821]/40'
                          }`}
                        />
                        {t.status}
                      </span>
                    </div>
                  );
                })}
                {filteredTrucks.length === 0 && (
                  <p className="px-5 py-10 text-center text-xs text-[#292821]/50">
                    {searchQuery ? 'No matching units found.' : 'No trucks added yet.'}
                  </p>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
