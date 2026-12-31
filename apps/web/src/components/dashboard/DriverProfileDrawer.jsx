export default function DriverProfileDrawer({ driver, documents = [], onClose }) {
  if (!driver) return null;

  const driverUserId = driver.userId || driver.user?.id || driver.id;
  const driverDocs = documents.filter(
    (d) => d.driverId === driverUserId || d.uploadedById === driverUserId
  );
  const medDoc = driverDocs.find((d) => d.docType === 'MEDICAL_CARD');
  const cdlDoc = driverDocs.find((d) => d.docType === 'CDL');
  const formatDocStatus = (doc, fallback) => {
    if (!doc) return fallback || 'No data updated';
    if (doc.expiryDate) return `Exp: ${new Date(doc.expiryDate).toLocaleDateString()}`;
    return doc.status || 'Verified';
  };

  const displayName = driver.user?.name || driver.name || driver.user?.email || 'Unnamed Driver';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const status = driver.status || (driver.user?.isActive === false ? 'Inactive' : 'Valid');
  const safetyScore = driver.safetyScore ?? 0;
  const openTasks = driver.openTasks ?? 0;
  const assignedUnit = driver.unitNumber ? `Unit ${driver.unitNumber}` : '—';
  const infractions = Array.isArray(driver.infractions) ? driver.infractions : [];
  const activities = Array.isArray(driver.activities) ? driver.activities : [];

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, safetyScore)) / 100) * circumference;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#292821]/40 backdrop-blur-[1px]">
      <div className="w-full max-w-lg bg-[#FAF9F6] h-full flex flex-col border-l border-[#EDE5D8] shadow-2xl">
        {/* Header */}
        <div className="p-6 bg-white border-b border-[#EDE5D8] space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#292821] text-[#FAF9F6] flex items-center justify-center font-semibold text-sm border border-[#C6A15B]/40">
                {initials}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#C6A15B] font-medium">
                  Driver Profile
                </p>
                <h3 className="text-lg font-semibold text-[#292821]">{displayName}</h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close driver profile"
              className="w-8 h-8 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821]/70 hover:text-[#292821] hover:border-[#C6A15B] flex items-center justify-center cursor-pointer"
            >
              &times;
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-[#292821]/80">
              {driver.licenseClass || 'Class —'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium">
              {status}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-[#292821]/80">
              {driver.riskLevel || 'Risk —'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] text-center">
              <p className="text-lg font-semibold text-[#292821]">{driver.safetyScore ?? '—'}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55 mt-0.5">
                Safety Score
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] text-center">
              <p className="text-lg font-semibold text-[#292821]">{openTasks}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55 mt-0.5">
                Open Tasks
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] text-center">
              <p className="text-lg font-semibold text-[#292821] truncate">{assignedUnit}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55 mt-0.5">
                Assigned Unit
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 space-y-5"
        >
          {/* Compliance Vault */}
          <div className="p-5 rounded-xl bg-white border border-[#EDE5D8] space-y-3">
            <p className="text-xs uppercase tracking-[0.14em] text-[#292821] font-semibold">
              Compliance Vault
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Medical Card</p>
                <p className="text-sm font-medium text-[#292821] mt-1">
                  {formatDocStatus(medDoc, driver.medicalExpiry)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">CDL / License</p>
                <p className="text-sm font-medium text-[#292821] mt-1">
                  {formatDocStatus(cdlDoc, driver.licenseExpiry)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">License #</p>
                <p className="text-sm font-medium text-[#292821] mt-1">
                  {driver.licenseNumber || 'No data updated'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Last Activity</p>
                <p className="text-sm font-medium text-[#292821] mt-1">
                  {driver.lastActivity || 'No data updated'}
                </p>
              </div>
            </div>
          </div>

          {/* Safety Matrix */}
          <div className="p-5 rounded-xl bg-white border border-[#EDE5D8] space-y-3">
            <p className="text-xs uppercase tracking-[0.14em] text-[#292821] font-semibold">
              Safety Matrix
            </p>
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
                  <circle cx="38" cy="38" r={radius} fill="none" stroke="#EDE5D8" strokeWidth="6" />
                  <circle
                    cx="38"
                    cy="38"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                  />
                </svg>
                <span className="absolute text-sm font-semibold text-emerald-700">
                  {driver.safetyScore ?? '—'}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-medium text-[#292821]">Fleet safety rating</p>
                <p className="text-[#292821]/70">
                  Underwriting flag: <span className="font-medium text-[#292821]">{driver.underwritingFlag || 'None'}</span>
                </p>
                <p className="text-[#C6A15B]">
                  {infractions.length} recorded infraction(s) on file.
                </p>
              </div>
            </div>
          </div>

          {/* Infractions */}
          <div className="p-5 rounded-xl bg-white border border-[#EDE5D8] space-y-2.5">
            <p className="text-xs uppercase tracking-[0.14em] text-[#292821] font-semibold">
              Infractions
            </p>
            {infractions.length > 0 ? (
              <ul className="space-y-2 text-xs text-[#292821]/80">
                {infractions.map((inf, idx) => (
                  <li key={idx} className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8]">
                    {inf}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#292821]/55">No data updated.</p>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="p-5 rounded-xl bg-white border border-[#EDE5D8] space-y-2.5">
            <p className="text-xs uppercase tracking-[0.14em] text-[#292821] font-semibold">
              Activity Timeline
            </p>
            {activities.length > 0 ? (
              <ul className="space-y-2 text-xs text-[#292821]/80">
                {activities.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] mt-1.5 shrink-0" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#292821]/55">No data updated.</p>
            )}
          </div>

          {/* Internal Notes */}
          <div className="p-5 rounded-xl bg-white border border-[#EDE5D8] space-y-2.5">
            <p className="text-xs uppercase tracking-[0.14em] text-[#292821] font-semibold">
              Internal Notes
            </p>
            <div className="p-3.5 rounded-lg border border-dashed border-[#EDE5D8] bg-[#FAF9F6] text-xs text-[#292821]/70">
              {driver.notes || 'No data updated.'}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-[#EDE5D8]">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-[#EDE5D8] bg-[#FAF9F6] text-xs font-medium text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
