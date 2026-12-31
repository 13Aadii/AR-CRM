import { useMemo, useState } from 'react';
import { apiFetch } from '../../services/api';
import StatCard from './StatCard';

const DETAIL_TABS = ['Overview', 'Compliance', 'Inspection', 'Maintenance', 'Insurance Impact'];

function VehicleStatusBadge({ status }) {
  const s = String(status || 'ACTIVE').toLowerCase();
  let cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let dot = 'bg-emerald-500';

  if (s.includes('watch') || s.includes('maint')) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
    dot = 'bg-amber-500';
  } else if (s.includes('oos') || s.includes('inactive') || s.includes('issue')) {
    cls = 'bg-red-50 text-red-700 border-red-200';
    dot = 'bg-red-500';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status || 'Active'}
    </span>
  );
}

export default function VehiclesSection({
  trucks = [],
  orgId = '',
  searchQuery = '',
  onRefresh,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [detailTab, setDetailTab] = useState('Overview');
  const [showAdd, setShowAdd] = useState(false);
  const [unitNumber, setUnitNumber] = useState('');
  const [pollutionExpiry, setPollutionExpiry] = useState('');
  const [pollutionFile, setPollutionFile] = useState(null);
  const [extraDocs, setExtraDocs] = useState([]);
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);

  const readFileAsBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });

  const uploadVehicleDoc = async (truckId, file, docType, expiryDate, title) => {
    const fileBase64 = await readFileAsBase64(file);
    await apiFetch(`/api/orgs/${orgId}/compliance/documents/upload`, {
      method: 'POST',
      body: JSON.stringify({
        ownerType: 'TRUCK',
        truckId,
        docType,
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        fileBase64,
        title: title || undefined,
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
      }),
    });
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    if (!orgId) return;
    if (!pollutionFile) {
      setFormErr('Please upload the Vehicle Pollution document.');
      return;
    }
    setFormErr('');
    setSaving(true);
    try {
      const created = await apiFetch(`/api/orgs/${orgId}/trucks`, {
        method: 'POST',
        body: JSON.stringify({ unitNumber }),
      });
      onRefresh?.();
      const truckId = created?.truck?.id;
      if (truckId) {
        await uploadVehicleDoc(
          truckId,
          pollutionFile,
          'INSPECTION',
          pollutionExpiry,
          `Vehicle Pollution (${unitNumber})`
        );
        for (const doc of extraDocs) {
          if (doc.file) {
            await uploadVehicleDoc(
              truckId,
              doc.file,
              'OTHER',
              doc.expiryDate || '',
              doc.title || `Additional Vehicle Doc (${unitNumber})`
            );
          }
        }
      }
      setUnitNumber('');
      setPollutionExpiry('');
      setPollutionFile(null);
      setExtraDocs([]);
      setShowAdd(false);
      onRefresh?.();
    } catch (err) {
      setFormErr(err.message || 'Could not add vehicle.');
    } finally {
      setSaving(false);
    }
  };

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

  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
  const selectedTruck =
    filteredTrucks.find((t) => t.id === selectedId) || (isDesktop ? filteredTrucks[0] : null) || null;

  const trailersCount = useMemo(
    () => trucks.filter((t) => String(t.unitType || '').toUpperCase() === 'TRAILER').length,
    [trucks]
  );

  const oosCount = useMemo(
    () => trucks.filter((t) => String(t.status || '').toUpperCase() === 'OOS').length,
    [trucks]
  );

  const healthScore = selectedTruck?.healthScore ?? 0;
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, healthScore)) / 100) * circumference;

  return (
    <section className="space-y-6">
      {/* Top 5 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          label="Total Units"
          value={trucks.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Trailers"
          value={trailersCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="6" width="20" height="10" rx="2" />
              <circle cx="7" cy="18" r="2" />
              <circle cx="17" cy="18" r="2" />
            </svg>
          }
        />
        <StatCard
          label="Reg. Approaching"
          value={0}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
            </svg>
          }
        />
        <StatCard
          label="Inspection Due"
          value={0}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" strokeLinecap="round" />
            </svg>
          }
        />
        <StatCard
          label="OOS"
          value={oosCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M4.93 4.93l14.14 14.14" strokeLinecap="round" />
            </svg>
          }
        />
      </div>

      {/* Header + Add Vehicle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-[#292821]">Fleet Vehicles</h2>
          <p className="text-xs text-[#292821]/60">
            Track vehicle numbers, pollution &amp; license expirations, and driver assignments.
          </p>
        </div>
        {orgId && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer"
          >
            {showAdd ? 'Cancel' : '+ Add Vehicle'}
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddVehicle}
          className="rounded-xl border border-[#EDE5D8] bg-white p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-[#292821]">Add New Vehicle</h3>
          {formErr && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                Vehicle Number *
              </label>
              <input
                type="text"
                required
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                placeholder="e.g. TRK-101"
                className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                Vehicle Pollution Expiry *
              </label>
              <input
                type="date"
                required
                value={pollutionExpiry}
                onChange={(e) => setPollutionExpiry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                Vehicle Pollution Document (PDF/Image) *
              </label>
              <input
                type="file"
                required
                accept=".pdf,image/jpeg,image/png"
                onChange={(e) => setPollutionFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#EDE5D8]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#292821]/75">
                Additional Documents (Optional — verified by Compliance Manager)
              </span>
              <button
                type="button"
                onClick={() =>
                  setExtraDocs((prev) => [...prev, { title: '', expiryDate: '', file: null }])
                }
                className="text-xs font-medium text-[#C6A15B] hover:underline cursor-pointer"
              >
                + Add More Documents
              </button>
            </div>

            {extraDocs.map((doc, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Document Title (optional)"
                  value={doc.title}
                  onChange={(e) => {
                    const next = [...extraDocs];
                    next[idx].title = e.target.value;
                    setExtraDocs(next);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
                />
                <input
                  type="date"
                  value={doc.expiryDate}
                  onChange={(e) => {
                    const next = [...extraDocs];
                    next[idx].expiryDate = e.target.value;
                    setExtraDocs(next);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png"
                    onChange={(e) => {
                      const next = [...extraDocs];
                      next[idx].file = e.target.files?.[0] || null;
                      setExtraDocs(next);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setExtraDocs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Vehicle'}
            </button>
          </div>
        </form>
      )}

      {/* Master-Detail Layout */}
      {filteredTrucks.length === 0 ? (
        <div className="rounded-xl border border-[#EDE5D8] bg-white p-12 text-center text-xs text-[#292821]/55">
          {searchQuery ? 'No matching vehicles found.' : 'No vehicles added yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left List */}
          <div className="lg:col-span-4 space-y-3">
            {filteredTrucks.map((t) => {
              const active = selectedTruck?.id === t.id;
              const score = t.healthScore ?? 0;
              return (
                <div key={t.id} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(active && !isDesktop ? null : t.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-white border-[#C6A15B] shadow-sm'
                        : 'bg-white border-[#EDE5D8] hover:border-[#C6A15B]/60'
                    }`}
                  >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#292821]">Unit {t.unitNumber}</p>
                      <p className="text-xs text-[#292821]/60 mt-0.5">
                        {[t.year, t.make, t.model].filter(Boolean).join(' ') || 'Vehicle'}
                      </p>
                    </div>
                    <VehicleStatusBadge status={t.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#292821]/80">
                      {t.assignments?.[0]?.driver
                        ? `Assigned: ${t.assignments[0].driver.name}`
                        : 'Unassigned'}
                    </span>
                    <span className="uppercase tracking-wider text-[10px] text-[#292821]/50">
                      {t.unitType || 'TRUCK'}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#EDE5D8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C6A15B]"
                      style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                    />
                  </div>
                  </button>
                  {active && (
                    <div className="lg:hidden rounded-2xl border border-[#EDE5D8] bg-white p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#292821]">
                          Unit {t.unitNumber} Details
                        </h4>
                        <button
                          type="button"
                          onClick={() => setSelectedId(null)}
                          className="px-2.5 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs font-medium text-[#292821]/75 hover:border-[#C6A15B] cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                          <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">VIN</p>
                          <p className="font-mono text-[#292821] mt-0.5 truncate">{t.vin || '—'}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                          <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Status</p>
                          <p className="font-medium text-[#292821] mt-0.5">{t.status || 'ACTIVE'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Detail Panel (Desktop) */}
          {selectedTruck && (
            <div className="hidden lg:block lg:col-span-8 rounded-2xl border border-[#EDE5D8] bg-white p-6 space-y-6">
              {/* Mobile Close */}
              <div className="flex justify-end lg:hidden -mb-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="px-2.5 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs font-medium text-[#292821]/75 hover:border-[#C6A15B] cursor-pointer"
                >
                  Close
                </button>
              </div>
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] flex items-center justify-center text-[#292821]">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#292821]">
                      Unit {selectedTruck.unitNumber}
                    </h3>
                    <p className="text-xs text-[#292821]/60">
                      {[selectedTruck.year, selectedTruck.make, selectedTruck.model]
                        .filter(Boolean)
                        .join(' ') || 'Vehicle Details'}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {selectedTruck.vin && (
                        <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#EDE5D8] text-[11px] text-[#292821]/75">
                          {selectedTruck.vin}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#EDE5D8] text-[11px] text-[#292821]/75">
                        {selectedTruck.unitType || 'Truck'}
                      </span>
                      <VehicleStatusBadge status={selectedTruck.status} />
                    </div>
                  </div>
                </div>

                {/* Health Score Ring */}
                <div className="flex flex-col items-center">
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r={radius} fill="none" stroke="#EDE5D8" strokeWidth="6" />
                      <circle
                        cx="40"
                        cy="40"
                        r={radius}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                      />
                    </svg>
                    <span className="absolute text-base font-semibold text-emerald-700">
                      {healthScore}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#292821]/60 mt-1">
                    Health Score
                  </span>
                </div>
              </div>

              {/* Detail Sub-tabs */}
              <div className="border-b border-[#EDE5D8] flex flex-wrap gap-5 text-xs">
                {DETAIL_TABS.map((tab) => {
                  const active = detailTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setDetailTab(tab)}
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

              {/* Overview Grid */}
              {detailTab === 'Overview' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8]">
                      <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">VIN</p>
                      <p className="text-sm font-medium text-[#292821] mt-1">
                        {selectedTruck.vin || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8]">
                      <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Plate</p>
                      <p className="text-sm font-medium text-[#292821] mt-1">
                        {selectedTruck.plateNumber || '—'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8]">
                      <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Unit Type</p>
                      <p className="text-sm font-medium text-[#292821] mt-1">
                        {selectedTruck.unitType || 'Truck'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8]">
                      <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">
                        Assigned Driver
                      </p>
                      <p className="text-sm font-medium text-[#292821] mt-1">
                        {selectedTruck.assignedDriver?.name || '—'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2">
                    <p className="text-[11px] uppercase tracking-wider text-[#292821]/60 font-medium">
                      Open Tasks
                    </p>
                    <p className="text-xs text-[#292821]/70 mt-1.5">
                      No open vehicle tasks
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-dashed border-[#EDE5D8] text-xs text-[#292821]/70">
                    Maintenance &mdash; Last PM {selectedTruck.lastPmDate || '—'}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer border border-[#C6A15B]/30"
                    >
                      Edit Vehicle Info
                    </button>
                  </div>
                </div>
              ) : (
                <p className="py-6 text-xs text-[#292821]/55">
                  No {detailTab.toLowerCase()} records available for Unit {selectedTruck.unitNumber}.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
