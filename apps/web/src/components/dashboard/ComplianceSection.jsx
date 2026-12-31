import { useMemo } from 'react';

function isExpiringOrExpired(dateStr, daysThreshold = 30) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const diffDays = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { state: 'expired', diffDays };
  if (diffDays <= daysThreshold) return { state: 'expiring', diffDays };
  return null;
}

export default function ComplianceSection({
  members = [],
  trucks = [],
  orgId,
  onOpenInsuranceBridge,
}) {
  const alerts = useMemo(() => {
    const items = [];

    members.forEach((m) => {
      if (orgId && m.organizationId && m.organizationId !== orgId) return;
      const name = m.user?.name || m.name || m.user?.email || 'Team Member';

      const med = isExpiringOrExpired(m.medicalExpiry);
      if (med) {
        items.push({
          id: `med-${m.id}`,
          type: 'DRIVER',
          title:
            med.state === 'expired'
              ? `Medical card expired — ${name}`
              : `Medical card expiring in ${med.diffDays} days — ${name}`,
          subtitle: `Expiration: ${m.medicalExpiry}`,
          severity: med.state === 'expired' ? 'danger' : 'warning',
          date: m.medicalExpiry,
          owner: name,
          stage: med.state === 'expired' ? 'Blocked' : 'Collect document',
          progress: med.state === 'expired' ? 25 : 50,
        });
      }

      const lic = isExpiringOrExpired(m.licenseExpiry);
      if (lic) {
        items.push({
          id: `lic-${m.id}`,
          type: 'DRIVER',
          title:
            lic.state === 'expired'
              ? `CDL / License expired — ${name}`
              : `CDL / License expiring in ${lic.diffDays} days — ${name}`,
          subtitle: `Expiration: ${m.licenseExpiry}`,
          severity: lic.state === 'expired' ? 'danger' : 'warning',
          date: m.licenseExpiry,
          owner: name,
          stage: lic.state === 'expired' ? 'Blocked' : 'Collect document',
          progress: lic.state === 'expired' ? 25 : 50,
        });
      }
    });

    trucks.forEach((t) => {
      const reg = isExpiringOrExpired(t.regExpiry);
      if (reg) {
        items.push({
          id: `reg-${t.id}`,
          type: 'VEHICLE',
          title:
            reg.state === 'expired'
              ? `Unit ${t.unitNumber} registration expired`
              : `Unit ${t.unitNumber} registration expires in ${reg.diffDays} days`,
          subtitle: `${[t.year, t.make, t.model].filter(Boolean).join(' ') || 'Vehicle'} — ${t.regExpiry}`,
          severity: reg.state === 'expired' ? 'danger' : 'warning',
          date: t.regExpiry,
          owner: 'Carrier Admin',
          stage: 'Payment & filing',
          progress: 60,
        });
      }
    });

    return items;
  }, [members, trucks, orgId]);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Left: Smart Alert Center */}
      <div className="rounded-2xl border border-[#EDE5D8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-[#292821]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3 className="text-sm font-semibold text-[#292821]">Smart Alert Center</h3>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
              alerts.length > 0
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {alerts.length > 0 ? `${alerts.length} active` : 'All OK'}
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="p-6 rounded-xl bg-emerald-50/60 border border-emerald-200 text-center space-y-1">
            <p className="text-sm font-medium text-emerald-800">All OK</p>
            <p className="text-xs text-emerald-700/80">
              No expiring or overdue compliance reports for your agency.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  alert.severity === 'danger'
                    ? 'bg-red-50/70 border-red-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#292821]">{alert.title}</p>
                  <p className="text-xs text-[#292821]/65 mt-0.5">{alert.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="shrink-0 px-3.5 py-1.5 rounded-lg bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 cursor-pointer"
                >
                  Fix Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: Renewal Workflow */}
      <div className="rounded-2xl border border-[#EDE5D8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-[#292821]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M23 4v6h-6M1 20v-6h6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3 className="text-sm font-semibold text-[#292821]">Renewal Workflow</h3>
          </div>
        </div>

        {alerts.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] text-center space-y-1">
            <p className="text-sm font-medium text-[#292821]">All OK</p>
            <p className="text-xs text-[#292821]/60">
              No active renewals required right now.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((item) => (
              <div
                key={`wf-${item.id}`}
                className="p-4 rounded-xl border border-[#EDE5D8] bg-[#FAF9F6]/60 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#292821]/55 font-medium">
                      {item.type}
                    </p>
                    <p className="text-sm font-medium text-[#292821] mt-0.5">{item.title}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#EDE5D8] text-[11px] font-medium text-[#292821]/80">
                    {item.stage}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-[#292821]/65">
                  <span>{item.date}</span>
                  <span>{item.owner}</span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#EDE5D8] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C6A15B]"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Insurance Impact */}
    <div className="rounded-2xl border border-[#EDE5D8] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-[#292821]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="text-sm font-semibold text-[#292821]">Insurance Impact</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-[#292821]/80">
            Readiness {alerts.length === 0 ? '100%' : `${Math.max(0, 100 - alerts.length * 5)}%`}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full border ${
              alerts.length > 0
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            Premium risk: {alerts.length > 0 ? 'Elevated' : 'Low'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-[#292821]/80">
            Audit: {alerts.length > 0 ? 'Attention' : 'Clean'}
          </span>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="p-6 rounded-xl bg-emerald-50/60 border border-emerald-200 text-center space-y-1">
          <p className="text-sm font-medium text-emerald-800">All OK</p>
          <p className="text-xs text-emerald-700/80">
            No insurance impact risks detected for your agency.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.slice(0, 4).map((item) => (
            <div
              key={`ins-${item.id}`}
              className={`p-4 rounded-xl border space-y-1 ${
                item.severity === 'danger'
                  ? 'bg-red-50/60 border-red-200'
                  : 'bg-amber-50/60 border-amber-200'
              }`}
            >
              <p className="text-sm font-medium text-[#292821]">{item.title}</p>
              <p className="text-xs text-[#292821]/65">{item.subtitle}</p>
              <p className="text-xs font-medium text-[#C6A15B] pt-1">
                {item.severity === 'danger' ? 'Coverage / liability exposure' : 'Conditional renewal risk'}
              </p>
            </div>
          ))}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={onOpenInsuranceBridge}
          className="text-xs font-medium text-[#C6A15B] hover:underline cursor-pointer"
        >
          Open Insurance Bridge &rarr;
        </button>
      </div>
    </div>
  </section>
  );
}
