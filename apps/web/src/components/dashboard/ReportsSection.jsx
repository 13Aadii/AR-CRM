import { useMemo } from 'react';
import StatCard from './StatCard';

function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsSection({ members = [], trucks = [], logs = [] }) {
  const drivers = useMemo(
    () => members.filter((m) => String(m.role || '').toUpperCase() === 'DRIVER'),
    [members]
  );

  const exportDriversCsv = () => {
    const rows = [
      ['Name', 'Email', 'Role', 'Status'],
      ...drivers.map((d) => [
        d.user?.name || d.name || '',
        d.user?.email || '',
        d.role || 'DRIVER',
        d.user?.isActive === false ? 'Inactive' : 'Active',
      ]),
    ];
    downloadCsv('agency-drivers-report.csv', rows);
  };

  const exportFleetCsv = () => {
    const rows = [
      ['Unit Number', 'Year', 'Make', 'Model', 'VIN', 'Status'],
      ...trucks.map((t) => [
        t.unitNumber || '',
        t.year || '',
        t.make || '',
        t.model || '',
        t.vin || '',
        t.status || '',
      ]),
    ];
    downloadCsv('agency-fleet-report.csv', rows);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium text-[#292821]">Reports &amp; Exports</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportDriversCsv}
            className="px-3.5 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer border border-[#C6A15B]/30"
          >
            Export Drivers CSV
          </button>
          <button
            type="button"
            onClick={exportFleetCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#EDE5D8] text-xs font-medium text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
          >
            Export Fleet CSV
          </button>
        </div>
      </div>

      {/* Top 3 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          label="Agency Drivers"
          value={drivers.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Fleet Units"
          value={trucks.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Audit Events"
          value={logs.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>

      {/* Recent Agency Audit Log */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#292821]">Recent Agency Activity</h3>
          <span className="text-xs text-[#292821]/55">{logs.length} events</span>
        </div>
        <div className="divide-y divide-[#EDE5D8] max-h-[360px] overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-medium text-[#292821]">{log.action}</span>{' '}
                <span className="text-[#292821]/60">
                  {log.actor?.email ? `by ${log.actor.email}` : ''}
                </span>
              </div>
              <span className="text-[#292821]/50">
                {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
              </span>
            </div>
          ))}
          {logs.length === 0 && (
            <p className="px-5 py-10 text-center text-xs text-[#292821]/55">
              No activity events recorded yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
