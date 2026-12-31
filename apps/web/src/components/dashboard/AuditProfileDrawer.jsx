import { useState } from 'react';

export default function AuditProfileDrawer({ driver, documents = [], onClose }) {
  const [note, setNote] = useState(driver?.notes || '');
  const [noteSaved, setNoteSaved] = useState(false);

  if (!driver) return null;

  const displayName = driver.user?.name || driver.name || driver.user?.email || 'Driver';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const driverUserId = driver.userId || driver.user?.id || driver.id;
  const driverDocs = documents.filter(
    (doc) => doc.driverId === driverUserId || doc.uploadedById === driverUserId
  );
  const cdlDoc = driverDocs.find((d) => d.docType === 'CDL');
  const medDoc = driverDocs.find((d) => d.docType === 'MEDICAL_CARD');
  const docStatus =
    driverDocs.length === 0
      ? 'Missing Docs'
      : driverDocs.some((d) => d.status === 'PENDING')
      ? 'Pending Review'
      : 'Compliant';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#292821]/40 backdrop-blur-[1px]">
      <div className="w-full max-w-lg bg-[#FAF9F6] h-full flex flex-col border-l border-[#EDE5D8] shadow-2xl">
        {/* Header */}
        <div className="p-6 bg-white border-b border-[#EDE5D8] flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#292821] text-[#FAF9F6] flex items-center justify-center font-semibold text-sm border border-[#C6A15B]/40">
              {initials}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#C6A15B] font-medium">
                Audit Profile
              </p>
              <h3 className="text-lg font-semibold text-[#292821]">{displayName}</h3>
              <p className="text-xs text-[#292821]/60 mt-0.5">
                {driver.user?.email || driver.licenseClass || 'Driver'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit profile"
            className="w-8 h-8 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821]/70 hover:text-[#292821] hover:border-[#C6A15B] flex items-center justify-center cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 space-y-5"
        >
          {/* CDL & Medical Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-white border border-[#EDE5D8] space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">CDL</p>
              <p className="text-sm font-semibold text-[#292821]">
                {cdlDoc ? cdlDoc.status : driver.licenseStatus || 'No data updated'}
              </p>
              <p className="text-xs text-[#292821]/60">
                {cdlDoc?.expiryDate
                  ? `Exp: ${new Date(cdlDoc.expiryDate).toLocaleDateString()}`
                  : driver.licenseExpiry || '—'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#EDE5D8] space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Medical</p>
              <p className="text-sm font-semibold text-[#292821]">
                {medDoc ? medDoc.status : driver.medicalStatus || 'No data updated'}
              </p>
              <p className="text-xs text-[#292821]/60">
                {medDoc?.expiryDate
                  ? `Exp: ${new Date(medDoc.expiryDate).toLocaleDateString()}`
                  : driver.medicalExpiry || '—'}
              </p>
            </div>
          </div>

          <div>
            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#C6A15B]/50 text-xs font-medium text-[#292821]">
              {docStatus}
            </span>
          </div>

          {/* Upload History */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#292821]">
              Upload history
            </h4>
            {driverDocs.length > 0 ? (
              <div className="space-y-2">
                {driverDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-lg bg-white border border-[#EDE5D8] flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-[#292821]">{doc.docType}</span>
                    <span className="text-[#292821]/60">{doc.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#292821]/55">No uploads on file</p>
            )}
          </div>

          {/* Timeline */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#292821]">
              Timeline
            </h4>
            {Array.isArray(driver.activities) && driver.activities.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-[#292821]/75">
                {driver.activities.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] mt-1.5 shrink-0" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#292821]/55">No data updated</p>
            )}
          </div>

          {/* Internal Notes */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#292821]">
              Internal notes
            </h4>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setNoteSaved(false);
              }}
              placeholder="Add compliance audit note..."
              className="w-full p-3 rounded-xl border border-[#EDE5D8] bg-white text-xs text-[#292821] focus:outline-none focus:border-[#C6A15B]"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setNoteSaved(true)}
                className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] border border-[#C6A15B]/40 text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer"
              >
                Save note
              </button>
              {noteSaved && (
                <span className="text-xs text-emerald-700 font-medium">Note saved</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
