import { useMemo, useState } from 'react';
import DriverProfileDrawer from './DriverProfileDrawer';
import StatCard from './StatCard';
import TablePagination from './TablePagination';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'high-risk', label: 'High Risk' },
  { id: 'expiring', label: 'Expiring Soon' },
  { id: 'missing-docs', label: 'Missing Docs' },
  { id: 'training', label: 'Training Required' },
];

function StatusBadge({ status }) {
  const normalized = String(status || 'Active').toLowerCase();
  let styles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let dot = 'bg-emerald-500';

  if (normalized.includes('pending') || (normalized.includes('expir') && normalized.includes('soon'))) {
    styles = 'bg-amber-50 text-amber-700 border-amber-200';
    dot = 'bg-amber-500';
  } else if (normalized.includes('expired') || normalized.includes('suspend') || normalized.includes('inactive')) {
    styles = 'bg-red-50 text-red-700 border-red-200';
    dot = 'bg-red-500';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status || 'Active'}
    </span>
  );
}

export default function DriversSection({ members = [], documents = [], orgId, searchQuery = '', onAddDriver }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const drivers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      const role = String(m.role || '').toUpperCase();
      if (role !== 'DRIVER') return false;
      if (orgId && m.organizationId && m.organizationId !== orgId) return false;

      const name = (m.user?.name || m.name || m.user?.email || '').toLowerCase();
      if (q && !name.includes(q)) return false;

      const status = String(m.status || (m.user?.isActive === false ? 'Inactive' : 'Valid')).toLowerCase();
      if (activeFilter === 'high-risk') return Number(m.safetyScore) < 70;
      if (activeFilter === 'expiring') return status.includes('expir');
      if (activeFilter === 'missing-docs') return !m.licenseExpiry && !m.medicalExpiry;
      if (activeFilter === 'training') return Boolean(m.trainingRequired);
      return true;
    });
  }, [members, searchQuery, activeFilter]);

  const agencyDrivers = useMemo(() => {
    return members.filter((m) => {
      const role = String(m.role || '').toUpperCase();
      if (role !== 'DRIVER') return false;
      if (orgId && m.organizationId && m.organizationId !== orgId) return false;
      return true;
    });
  }, [members, orgId]);

  const validCount = useMemo(
    () =>
      agencyDrivers.filter((m) => {
        const s = String(m.status || (m.user?.isActive === false ? 'Inactive' : 'Valid')).toLowerCase();
        return s.includes('valid') || s.includes('active');
      }).length,
    [agencyDrivers]
  );

  const expiringCount = useMemo(
    () =>
      agencyDrivers.filter((m) => String(m.status || '').toLowerCase().includes('expir')).length,
    [agencyDrivers]
  );

  const missingDocsCount = useMemo(
    () => agencyDrivers.filter((m) => !m.licenseExpiry && !m.medicalExpiry).length,
    [agencyDrivers]
  );

  return (
    <section className="space-y-6">
      {/* Top 4 Driver Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Drivers"
          value={agencyDrivers.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Active / Valid"
          value={validCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Expiring Soon"
          value={expiringCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Missing Docs"
          value={missingDocsCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>

      {/* Filter Pills + Add Driver */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#292821] text-[#FAF9F6] border-[#292821]'
                    : 'bg-white text-[#292821]/75 border-[#EDE5D8] hover:border-[#C6A15B]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddDriver}
          className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#C6A15B]/90 transition-colors cursor-pointer"
        >
          + Add Driver
        </button>
      </div>

      {/* Drivers Table */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
              <tr>
                <th className="px-5 py-3.5 font-medium">Driver</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Safety</th>
                <th className="px-5 py-3.5 font-medium">License / Medical</th>
                <th className="px-5 py-3.5 font-medium">Unit</th>
                <th className="px-5 py-3.5 font-medium">Tasks</th>
                <th className="px-5 py-3.5 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE5D8]">
              {drivers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => {
                const displayName = m.user?.name || m.name || m.user?.email || 'Unnamed Driver';
                const driverUid = m.userId || m.user?.id || m.id;
                const hasVerifiedDoc = documents.some(
                  (d) =>
                    (d.driverId === driverUid || d.uploadedById === driverUid) &&
                    String(d.status || '').toUpperCase() === 'VERIFIED'
                );
                const status =
                  m.user?.isActive === false
                    ? 'Inactive'
                    : hasVerifiedDoc
                    ? 'Active'
                    : 'Pending Compliance';
                const licenseMedical =
                  m.licenseExpiry || m.medicalExpiry
                    ? `${m.licenseExpiry || '—'} / ${m.medicalExpiry || '—'}`
                    : '—';

                return (
                  <tr key={m.id || displayName} className="hover:bg-[#FAF9F6]/70 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#292821]">{displayName}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-5 py-3.5 text-[#292821]/80">{m.safetyScore ?? '—'}</td>
                    <td className="px-5 py-3.5 text-[#292821]/75 text-xs">{licenseMedical}</td>
                    <td className="px-5 py-3.5 text-[#292821]/80">
                      {m.unitNumber ? `Unit ${m.unitNumber}` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-[#292821]/80">{m.openTasks ?? 0}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedDriver(m)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs font-medium text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 text-[#C6A15B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Profile
                      </button>
                    </td>
                  </tr>
                );
              })}

              {drivers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#292821]/50">
                    {searchQuery ? 'No matching drivers found.' : 'No drivers added yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={page}
          totalItems={drivers.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <DriverProfileDrawer
        driver={selectedDriver}
        documents={documents}
        onClose={() => setSelectedDriver(null)}
      />
    </section>
  );
}
