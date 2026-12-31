import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CarrierSidebar from '../../components/dashboard/CarrierSidebar';
import CarrierTopbar from '../../components/dashboard/CarrierTopbar';
import StatCard from '../../components/dashboard/StatCard';
import DocumentsSection from '../../components/dashboard/DocumentsSection';
import ReportsSection from '../../components/dashboard/ReportsSection';
import AuditProfileDrawer from '../../components/dashboard/AuditProfileDrawer';
import VehiclesComplianceSection from '../../components/dashboard/VehiclesComplianceSection';
import ExpirationMatrixSection from '../../components/dashboard/ExpirationMatrixSection';
import SettingsSection from '../../components/dashboard/SettingsSection';
import TablePagination from '../../components/dashboard/TablePagination';
import '../../styles/Dashboard.css';

const COMPLIANCE_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', section: 'OPERATIONS' },
  { id: 'drivers', label: 'Drivers Compliance', icon: 'drivers' },
  { id: 'vehicles', label: 'Vehicles Compliance', icon: 'vehicles' },
  { id: 'matrix', label: 'Expiration Matrix', icon: 'compliance' },
  { id: 'vault', label: 'Documents Vault', icon: 'documents', section: 'RECORDS' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const COMPLIANCE_NOTES = {
  vehicles: {
    title: 'Vehicles Compliance',
    subtitle: 'Track vehicle registrations, annual inspections, and equipment compliance',
  },
  matrix: {
    title: 'Expiration Matrix',
    subtitle: 'Monitor upcoming 30-day credential and policy expirations across your agency',
  },
  tasks: {
    title: 'Task Manager',
    subtitle: 'Review and process pending compliance verification tasks',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Manage your profile and password',
  },
  'doc-status': {
    title: 'Doc Update Status',
    subtitle: 'Track document submission and verification status across drivers and units',
  },
  deactivation: {
    title: 'Asset Deactivation',
    subtitle: 'Manage suspended or non-compliant drivers and out-of-service vehicles',
  },
  vault: {
    title: 'Documents Vault',
    subtitle: 'Search and filter all stored compliance, safety, and insurance documents',
  },
  reports: {
    title: 'Audit & Reports',
    subtitle: 'Export compliance records and review agency audit activity',
  },
};

export default function ComplianceDashboard() {
  const { user, memberships } = useAuth();
  const orgId = memberships[0]?.organizationId;
  const orgName = memberships[0]?.organization?.name || '';
  const userName = user?.name || user?.email?.split('@')[0] || '';

  const [documents, setDocuments] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [members, setMembers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [auditDriver, setAuditDriver] = useState(null);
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

  const load = async () => {
    if (!orgId) return;
    try {
      const [docs, exp, mem, trk] = await Promise.all([
        apiFetch(`/api/orgs/${orgId}/compliance/documents`),
        apiFetch(`/api/orgs/${orgId}/compliance/expiring?days=30`),
        apiFetch(`/api/orgs/${orgId}/members`),
        apiFetch(`/api/orgs/${orgId}/trucks`),
      ]);
      setDocuments(docs.documents || []);
      setExpiring(exp.documents || []);
      setMembers(mem.members || []);
      setTrucks(trk.trucks || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await load();
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const [expiryInputs] = useState({});
  const [queuePage, setQueuePage] = useState(1);
  const QUEUE_PAGE_SIZE = 5;

  const verifyDoc = async (docId, status) => {
    await apiFetch(`/api/orgs/${orgId}/compliance/documents/${docId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        expiryDate: expiryInputs[docId] || undefined,
      }),
    });
    load();
  };

  const pendingDocs = useMemo(
    () => documents.filter((d) => String(d.status || '').toUpperCase() === 'PENDING'),
    [documents]
  );

  const verifiedDocs = useMemo(
    () => documents.filter((d) => String(d.status || '').toUpperCase() === 'VERIFIED'),
    [documents]
  );

  const agencyDrivers = useMemo(
    () =>
      members.filter((m) => {
        const role = String(m.role || '').toUpperCase();
        if (role !== 'DRIVER') return false;
        if (orgId && m.organizationId && m.organizationId !== orgId) return false;
        return true;
      }),
    [members, orgId]
  );

  return (
    <div className="flex bg-[#FAF9F6] text-[#292821]">
      <CarrierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        orgName={orgName || 'Compliance'}
        portalSubtitle="Compliance Manager"
        userName={userName}
        userRole="Compliance Manager"
        navItems={COMPLIANCE_NAV}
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
          userRole="Compliance Manager"
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          quickActions={[
            { id: 'matrix', label: 'Expiration Matrix' },
            { id: 'vault', label: 'Documents Vault' },
          ]}
          onQuickAction={(id) => setActiveTab(id)}
          notificationCount={expiring.length}
        />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4 sm:space-y-6">
          {activeTab !== 'dashboard' && activeTab !== 'drivers' && COMPLIANCE_NOTES[activeTab] && (
            <div className="rounded-xl border border-[#EDE5D8] bg-white p-5">
              <h2 className="text-base font-semibold text-[#292821]">
                {COMPLIANCE_NOTES[activeTab].title}
              </h2>
              <p className="text-xs text-[#292821]/60 mt-1">
                {COMPLIANCE_NOTES[activeTab].subtitle}
              </p>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <>
              {/* Hero Banner */}
              <section className="relative overflow-hidden rounded-2xl bg-[#292821] text-[#FAF9F6] p-4 sm:p-8 border border-[#C6A15B]/30 shadow-sm">
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
                  <div className="max-w-2xl space-y-2 sm:space-y-3">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF9F6]/10 border border-[#C6A15B]/40 text-[11px] uppercase tracking-[0.18em] text-[#C6A15B] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
                      Compliance Console Active
                    </span>
                    <h2 className="text-xl sm:text-3xl font-light tracking-tight">
                      Welcome back{userName ? <>, <span className="font-medium text-white">{userName}</span></> : ''}!
                    </h2>
                    <p className="text-xs sm:text-sm text-[#FAF9F6]/75 leading-relaxed">
                      Verify driver and vehicle compliance documents, monitor 30-day expirations,
                      and keep your agency audit-ready.
                    </p>
                  </div>
                </div>
              </section>

              {/* Stat Cards */}
              <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <StatCard
                  label="Total Documents"
                  value={documents.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
                <StatCard
                  label="Pending Review"
                  value={pendingDocs.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
                <StatCard
                  label="Verified"
                  value={verifiedDocs.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
                <StatCard
                  label="Expiring (30d)"
                  value={expiring.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                    </svg>
                  }
                />
              </section>
            </>
          )}

          {activeTab === 'drivers' ? (
            <section className="space-y-4">
              <div className="rounded-xl border border-[#EDE5D8] bg-white p-5">
                <h2 className="text-base font-semibold text-[#292821]">Drivers Compliance</h2>
                <p className="text-xs text-[#292821]/60 mt-1">
                  Perform full license renewals and medical card qualification audits
                </p>
              </div>

              <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Driver Info</th>
                        <th className="px-5 py-3.5 font-medium">License Exp</th>
                        <th className="px-5 py-3.5 font-medium">Medical Exp</th>
                        <th className="px-5 py-3.5 font-medium">Doc Status</th>
                        <th className="px-5 py-3.5 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE5D8]">
                      {agencyDrivers.map((d) => {
                        const name = d.user?.name || d.name || d.user?.email || 'Driver';
                        const driverDocs = documents.filter(
                          (doc) => doc.ownerId === d.userId || doc.ownerId === d.id
                        );
                        const docStatus =
                          driverDocs.length === 0 ? 'Missing Docs' : d.docStatus || 'Valid';
                        return (
                          <tr key={d.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                            <td className="px-5 py-3.5">
                              <p className="font-medium text-[#292821]">{name}</p>
                              <p className="text-[11px] text-[#292821]/55">{orgName || '—'}</p>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#292821]/80">
                              {d.licenseExpiry || 'No data updated'}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#292821]/80">
                              {d.medicalExpiry || 'No data updated'}
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                  docStatus === 'Valid'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {docStatus}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setAuditDriver(d)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#292821] text-[#FAF9F6] border border-[#C6A15B]/40 text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Audit Profile
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {agencyDrivers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#292821]/55">
                            No drivers found for this agency.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : activeTab === 'vehicles' ? (
            <VehiclesComplianceSection trucks={trucks} searchQuery={searchQuery} />
          ) : activeTab === 'matrix' ? (
            <ExpirationMatrixSection
              expiring={expiring}
              onResolve={(id) => verifyDoc(id, 'VERIFIED')}
            />
          ) : activeTab === 'vault' ? (
            <DocumentsSection
              documents={documents}
              searchQuery={searchQuery}
              orgId={orgId}
              canVerify
              onRefresh={load}
            />
          ) : activeTab === 'reports' ? (
            <ReportsSection />
          ) : (
            <>
              {/* Expiring Within 30 Days */}
              <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#292821]">
                    Expiring Within 30 Days ({expiring.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#EDE5D8]">
                  {expiring.map((d) => (
                    <div key={d.id} className="px-5 py-3 flex items-center justify-between text-xs">
                      <span>
                        <strong>{d.docType}</strong> ({d.ownerType})
                      </span>
                      <span className="text-[#C6A15B] font-medium">
                        Expires {new Date(d.expiryDate).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                  {expiring.length === 0 && (
                    <p className="px-5 py-8 text-center text-xs text-[#292821]/55">
                      No documents expiring in the next 30 days.
                    </p>
                  )}
                </div>
              </section>

              {/* Document Verification Queue */}
              <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden shadow-xs">
                <div className="px-4 sm:px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between bg-[#FAF9F6]/50">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-semibold">
                      Document Queue
                    </p>
                    <h3 className="text-base font-semibold text-[#292821] mt-0.5">
                      Compliance Verification Queue
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#EDE5D8]/60 text-[11px] font-medium text-[#292821]/75">
                    {documents.length} {documents.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="divide-y divide-[#EDE5D8]">
                  {documents
                    .slice((queuePage - 1) * QUEUE_PAGE_SIZE, queuePage * QUEUE_PAGE_SIZE)
                    .map((d) => {
                    const statusUpper = String(d.status || '').toUpperCase();
                    const statusBadge =
                      statusUpper === 'VERIFIED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : statusUpper === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200';
                    const statusDot =
                      statusUpper === 'VERIFIED'
                        ? 'bg-emerald-500'
                        : statusUpper === 'REJECTED'
                        ? 'bg-rose-500'
                        : 'bg-amber-500';
                    return (
                      <div
                        key={d.id}
                        className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-sm hover:bg-[#FAF9F6]/70 transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#292821]">
                              {String(d.docType || '').replaceAll('_', ' ')}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#EDE5D8] text-[10px] font-medium uppercase tracking-wider text-[#292821]/70">
                              {d.ownerType}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                            {d.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('vault')}
                          className="px-3 py-1.5 rounded-lg bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer shrink-0"
                        >
                          Review in Vault
                        </button>
                      </div>
                    );
                  })}
                  {documents.length === 0 && (
                    <p className="px-5 py-8 text-center text-xs text-[#292821]/55">
                      No documents in queue.
                    </p>
                  )}
                </div>
                <TablePagination
                  page={queuePage}
                  totalItems={documents.length}
                  pageSize={QUEUE_PAGE_SIZE}
                  onPageChange={setQueuePage}
                />
              </section>
            </>
          )}
          {activeTab === 'settings' && (
            <SettingsSection
              orgName={orgName}
              orgId={orgId}
              user={user}
              role="COMPLIANCE_MANAGER"
            />
          )}
        </main>
      </div>

      <AuditProfileDrawer
        driver={auditDriver}
        documents={documents}
        onClose={() => setAuditDriver(null)}
      />
    </div>
  );
}
