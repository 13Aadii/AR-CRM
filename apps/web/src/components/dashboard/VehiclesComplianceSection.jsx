import { useMemo, useState } from 'react';

const TABS = [
  'Registration Tracker',
  'Permits Vault',
  'Maintenance Compliance',
];

export default function VehiclesComplianceSection({ trucks = [], searchQuery = '' }) {
  const [selectedId, setSelectedId] = useState(null);
  const [subTab, setSubTab] = useState('Registration Tracker');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trucks;
    return trucks.filter(
      (t) =>
        String(t.unitNumber || '').toLowerCase().includes(q) ||
        String(t.make || '').toLowerCase().includes(q) ||
        String(t.model || '').toLowerCase().includes(q)
    );
  }, [trucks, searchQuery]);

  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
  const selected =
    filtered.find((t) => t.id === selectedId) || (isDesktop ? filtered[0] : null) || null;

  if (filtered.length === 0) {
    return (
      <div className="rounded-xl border border-[#EDE5D8] bg-white p-10 text-center text-xs text-[#292821]/55">
        {searchQuery ? 'No matching vehicles found.' : 'No vehicles found for this agency.'}
      </div>
    );
  }

  const renderDetailPanel = (unit) => (
    <div className="rounded-2xl border border-[#EDE5D8] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex justify-end lg:hidden -mb-2">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="px-2.5 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs font-medium text-[#292821]/75 hover:border-[#C6A15B] cursor-pointer"
        >
          Close
        </button>
      </div>
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-[#292821] text-[#FAF9F6] flex items-center justify-center border border-[#C6A15B]/40 shrink-0">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#292821] truncate">
            Unit {unit.unitNumber} ({unit.unitType || 'Truck'})
          </h3>
          <p className="text-xs text-[#292821]/55 truncate">
            System Asset ID: {unit.id}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-[#EDE5D8] flex flex-wrap gap-5 text-xs">
        {TABS.map((tab) => {
          const active = subTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#C6A15B] text-[#292821] font-semibold'
                  : 'border-transparent text-[#292821]/60 hover:text-[#292821]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {subTab === 'Registration Tracker' ? (
        <div className="p-5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#292821]/55 font-medium">
              Registration Expiration Date
            </p>
            <p className="text-base font-semibold text-[#292821] mt-1">
              {unit.regExpiry || 'No data updated'}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-[#EDE5D8] text-xs font-medium text-[#292821]/75">
            {unit.regExpiry ? unit.status || 'Active' : 'Pending'}
          </span>
        </div>
      ) : (
        <p className="py-6 text-xs text-[#292821]/55">
          No {subTab.toLowerCase()} records updated for Unit {unit.unitNumber}.
        </p>
      )}
    </div>
  );

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Unit List */}
      <div className="lg:col-span-4 space-y-3">
        {filtered.map((t) => {
          const active = selected?.id === t.id;
          return (
            <div key={t.id} className="space-y-2">
              <button
                type="button"
                onClick={() => setSelectedId(active && !isDesktop ? null : t.id)}
                className={`w-full text-left p-4 rounded-xl border flex items-center gap-3.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-white border-[#C6A15B] shadow-sm'
                    : 'bg-white border-[#EDE5D8] hover:border-[#C6A15B]/60'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] flex items-center justify-center text-[#292821] shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#292821] truncate">
                    Unit {t.unitNumber}
                  </p>
                  <p className="text-xs text-[#292821]/60 truncate">{t.unitType || 'Truck'}</p>
                </div>
              </button>
              {active && <div className="lg:hidden">{renderDetailPanel(t)}</div>}
            </div>
          );
        })}
      </div>

      {/* Right: Unit Compliance Detail (Desktop) */}
      {selected && (
        <div className="hidden lg:block lg:col-span-8">
          {renderDetailPanel(selected)}
        </div>
      )}
    </section>
  );
}
