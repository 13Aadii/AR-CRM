import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch, apiUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CarrierSidebar from '../../components/dashboard/CarrierSidebar';
import CarrierTopbar from '../../components/dashboard/CarrierTopbar';
import StatCard from '../../components/dashboard/StatCard';
import SettingsSection from '../../components/dashboard/SettingsSection';
import '../../styles/Dashboard.css';

const DRIVER_NAV = [
  { id: 'dashboard', label: 'Home', subtitle: 'See your status', icon: 'dashboard' },
  { id: 'documents', label: 'My papers', subtitle: 'License, medical card', icon: 'documents' },
  { id: 'vehicle', label: 'My record', subtitle: 'Inspections & history', icon: 'vehicles' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const DRIVER_NOTES = {
  documents: {
    title: 'My Papers',
    subtitle: 'Upload and track your CDL, Medical Certificate, and compliance documents',
  },
  vehicle: {
    title: 'My Record',
    subtitle: 'View your assigned vehicle details and complete your daily pre-trip check',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Manage your notification preferences and OTP-verified account security',
  },
};

export default function DriverDashboard() {
  const { user, memberships } = useAuth();
  const orgId = memberships[0]?.organizationId;
  const orgName = memberships[0]?.organization?.name || '';
  const userName = user?.name || user?.email?.split('@')[0] || '';

  const [data, setData] = useState({ assignedTrucks: [], documents: [], pendingLawUpdates: [] });
  const [searchParams, setSearchParams] = useSearchParams();
  const [docTypeOpen, setDocTypeOpen] = useState(false);
  const docTypeRef = useRef(null);

  const DOC_TYPE_OPTIONS = [
    { value: 'CDL', label: "Commercial Driver's License (CDL)" },
    { value: 'MEDICAL_CARD', label: 'Medical Certificate' },
    { value: 'MVR', label: 'Motor Vehicle Record (MVR)' },
    { value: 'ANNUAL_VIOLATIONS', label: 'Annual Certificate of Violations' },
    { value: 'OTHER', label: 'Other' },
  ];

  useEffect(() => {
    const handleOutside = (e) => {
      if (docTypeRef.current && !docTypeRef.current.contains(e.target)) {
        setDocTypeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleDocTypeKeyDown = (e) => {
    const idx = DOC_TYPE_OPTIONS.findIndex((o) => o.value === docType);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!docTypeOpen) setDocTypeOpen(true);
      else setDocType(DOC_TYPE_OPTIONS[(idx + 1) % DOC_TYPE_OPTIONS.length].value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!docTypeOpen) setDocTypeOpen(true);
      else setDocType(DOC_TYPE_OPTIONS[(idx - 1 + DOC_TYPE_OPTIONS.length) % DOC_TYPE_OPTIONS.length].value);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setDocTypeOpen((prev) => !prev);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setDocTypeOpen(false);
    }
  };

  const activeTab = searchParams.get('tab') || 'dashboard';
  const setActiveTab = (tab) => {
    if (tab === 'dashboard') setSearchParams({});
    else setSearchParams({ tab });
  };
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [checklist, setChecklist] = useState({
    brakes: false,
    tires: false,
    lights: false,
    mirrors: false,
    coupling: false,
  });

  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('CDL');
  const [docFile, setDocFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [uploadErr, setUploadErr] = useState('');

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docTitle.trim() || !docFile) {
      setUploadErr('Please enter a document title and choose a file.');
      return;
    }
    setUploadErr('');
    setUploadMsg('');
    setUploading(true);
    try {
      const fileBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(docFile);
      });

      const res = await fetch(apiUrl(`/api/orgs/${orgId}/compliance/documents/upload`), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerType: 'DRIVER',
          docType: docType === 'MVR' || docType === 'ANNUAL_VIOLATIONS' ? 'OTHER' : docType,
          title: docTitle.trim(),
          fileName: docFile.name,
          mimeType: docFile.type || 'application/pdf',
          fileBase64,
        }),
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadErr(resData.error || 'Could not upload document.');
        return;
      }
      setUploadMsg('Document uploaded successfully.');
      setDocTitle('');
      setDocFile(null);
      load();
    } catch {
      setUploadErr('Network error while uploading document.');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('sidebar-toggle', { detail: { open: sidebarOpen } }));
  }, [sidebarOpen]);

  const load = async () => {
    if (!orgId) return;
    try {
      const res = await apiFetch(`/api/orgs/${orgId}/driver/me`);
      setData(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, [orgId]);

  const acknowledgeLaw = async (lawId) => {
    await apiFetch(`/api/orgs/${orgId}/compliance/laws/${lawId}/acknowledge`, {
      method: 'POST',
    });
    load();
  };

  return (
    <div className="flex bg-[#FAF9F6] text-[#292821]">
      <CarrierSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        orgName={orgName || 'Driver'}
        portalSubtitle="Driver Portal"
        userName={userName}
        userRole="Driver"
        navItems={DRIVER_NAV}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ${sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
          }`}
      >
        <CarrierTopbar
          orgName={orgName}
          userName={userName}
          userRole="Driver"
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          quickActions={[
            { id: 'documents', label: 'Upload Papers' },
            { id: 'vehicle', label: 'Pre-Trip Check' },
            { id: 'settings', label: 'Portal Settings' },
          ]}
          onQuickAction={(id) => setActiveTab(id)}
          notificationCount={data.pendingLawUpdates.length}
        />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4 sm:space-y-6">
          {activeTab !== 'dashboard' && DRIVER_NOTES[activeTab] && (
            <div className="rounded-xl border border-[#EDE5D8] bg-white p-5">
              <h2 className="text-base font-semibold text-[#292821]">
                {DRIVER_NOTES[activeTab].title}
              </h2>
              <p className="text-xs text-[#292821]/60 mt-1">
                {DRIVER_NOTES[activeTab].subtitle}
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
                      Driver Console Active
                    </span>
                    <h2 className="text-xl sm:text-3xl font-light tracking-tight">
                      Welcome back{userName ? <>, <span className="font-medium text-white">{userName}</span></> : ''}!
                    </h2>
                    <p className="text-xs sm:text-sm text-[#FAF9F6]/75 leading-relaxed">
                      View your assigned vehicle, manage compliance documents, and acknowledge
                      regulatory law updates in real time.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('documents')}
                      className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#d4b06a] transition-colors cursor-pointer"
                    >
                      Upload Document
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('vehicle')}
                      className="px-4 py-2 rounded-xl bg-[#FAF9F6]/10 border border-[#FAF9F6]/20 text-[#FAF9F6] text-xs font-medium hover:bg-[#FAF9F6]/20 transition-colors cursor-pointer"
                    >
                      Pre-Trip Inspection
                    </button>
                  </div>
                </div>
              </section>

              {/* Stat Cards */}
              <section className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                <StatCard
                  label="Assigned Vehicles"
                  value={data.assignedTrucks.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
                <StatCard
                  label="My Documents"
                  value={data.documents.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
                <StatCard
                  label="Pending Law Updates"
                  value={data.pendingLawUpdates.length}
                  icon={
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" strokeLinecap="round" />
                    </svg>
                  }
                />
              </section>
            </>
          )}

          {(activeTab === 'dashboard' || activeTab === 'vehicle') && (
            <>
              {activeTab === 'vehicle' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                  <StatCard
                    label="Assigned Units"
                    value={data.assignedTrucks.length}
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Vehicle Status"
                    value={data.assignedTrucks[0]?.status || 'Unassigned'}
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Pre-Trip Checklist"
                    value={`${Object.values(checklist).filter(Boolean).length}/5`}
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" strokeLinecap="round" />
                      </svg>
                    }
                  />
                </div>
              )}

              <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#292821]">Assigned Vehicle</h3>
                  <span className="text-xs text-[#292821]/55">
                    {data.assignedTrucks.length}{' '}
                    {data.assignedTrucks.length === 1 ? 'unit' : 'units'}
                  </span>
                </div>
                <div className="p-5">
                  {data.assignedTrucks.length === 0 ? (
                    <p className="text-xs text-[#292821]/55">No vehicle currently assigned.</p>
                  ) : (
                    <div className="space-y-4">
                      {data.assignedTrucks.map((t) => (
                        <div
                          key={t.id}
                          className="p-4 rounded-xl border border-[#EDE5D8] bg-[#FAF9F6]/60 space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#292821] text-[#FAF9F6] flex items-center justify-center border border-[#C6A15B]/40">
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                  <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-[#292821]">
                                  Unit #{t.unitNumber}
                                </p>
                                <p className="text-xs text-[#292821]/60">
                                  {[t.year, t.make, t.model].filter(Boolean).join(' ') || 'Vehicle'}
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                              {t.status || 'Active'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="p-3 rounded-lg bg-white border border-[#EDE5D8]">
                              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">VIN</p>
                              <p className="text-xs font-medium text-[#292821] mt-1 truncate">
                                {t.vin || '—'}
                              </p>
                            </div>
                            <div className="p-3 rounded-lg bg-white border border-[#EDE5D8]">
                              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Plate</p>
                              <p className="text-xs font-medium text-[#292821] mt-1">
                                {t.licensePlate || t.plateNumber || '—'}
                              </p>
                            </div>
                            <div className="p-3 rounded-lg bg-white border border-[#EDE5D8]">
                              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Type</p>
                              <p className="text-xs font-medium text-[#292821] mt-1">
                                {t.unitType || 'Truck'}
                              </p>
                            </div>
                            <div className="p-3 rounded-lg bg-white border border-[#EDE5D8]">
                              <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Reg. Expiry</p>
                              <p className="text-xs font-medium text-[#292821] mt-1">
                                {t.regExpiry || '—'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {activeTab === 'vehicle' && (
                <section className="rounded-xl border border-[#EDE5D8] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#292821]">
                      Daily Pre-Trip Inspection Checklist
                    </h3>
                    <span className="text-xs text-[#292821]/60">
                      {Object.values(checklist).filter(Boolean).length} of 5 checked
                    </span>
                  </div>
                  <div className="divide-y divide-[#EDE5D8]">
                    {[
                      { key: 'brakes', label: 'Brakes & Air Lines' },
                      { key: 'tires', label: 'Tires, Wheels & Lug Nuts' },
                      { key: 'lights', label: 'Lights, Signals & Reflectors' },
                      { key: 'mirrors', label: 'Mirrors, Wipers & Windshield' },
                      { key: 'coupling', label: 'Coupling, Fifth Wheel & Safety Chains' },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="py-3 flex items-center justify-between gap-3 text-sm cursor-pointer"
                      >
                        <span className="text-[#292821]">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={checklist[item.key]}
                          onChange={() =>
                            setChecklist((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                          }
                          className="w-4 h-4 accent-[#C6A15B] cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {(activeTab === 'dashboard' || activeTab === 'documents') && (
            <>
              {activeTab === 'documents' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                  <StatCard
                    label="Total Documents"
                    value={data.documents.length}
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Verified"
                    value={
                      data.documents.filter(
                        (d) => String(d.status || '').toUpperCase() === 'VERIFIED'
                      ).length
                    }
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    }
                  />
                  <StatCard
                    label="Pending / Missing"
                    value={Math.max(
                      0,
                      4 -
                      data.documents.filter(
                        (d) => String(d.status || '').toUpperCase() === 'VERIFIED'
                      ).length
                    )}
                    icon={
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                      </svg>
                    }
                  />
                </div>
              )}

              <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                      My Paperwork &amp; Records
                    </p>
                    <h3 className="text-base font-medium text-[#292821] mt-0.5">My Documents</h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-xs font-medium text-[#292821]/70">
                    {data.documents.length} files
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Document Type</th>
                        <th className="px-5 py-3.5 font-medium">File</th>
                        <th className="px-5 py-3.5 font-medium">Expiration</th>
                        <th className="px-5 py-3.5 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE5D8]">
                      {data.documents.map((d) => {
                        const st = String(d.status || '').toUpperCase();
                        const badgeCls =
                          st === 'VERIFIED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : st === 'REJECTED'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200';
                        return (
                          <tr key={d.id} className="hover:bg-[#FAF9F6]/70 transition-colors text-xs">
                            <td className="px-5 py-3.5 font-medium text-[#292821]">{d.docType}</td>
                            <td className="px-5 py-3.5 text-[#292821]/75">{d.fileName || '—'}</td>
                            <td className="px-5 py-3.5 text-[#292821]/75">
                              {d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full border font-medium ${badgeCls}`}
                              >
                                {d.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {data.documents.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-5 py-10 text-center text-xs text-[#292821]/55">
                            No documents uploaded.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {activeTab === 'documents' && (
                <>
                  <section className="rounded-xl border border-[#EDE5D8] bg-white p-5 space-y-4">
                    <h3 className="text-sm font-semibold text-[#292821]">Upload Document</h3>
                    {uploadMsg && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                        {uploadMsg}
                      </div>
                    )}
                    {uploadErr && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                        {uploadErr}
                      </div>
                    )}
                    <form onSubmit={handleUploadDoc} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                          Document Title
                        </label>
                        <input
                          type="text"
                          required
                          value={docTitle}
                          onChange={(e) => setDocTitle(e.target.value)}
                          placeholder="e.g. Class A CDL Front"
                          className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-xs focus:outline-none focus:border-[#C6A15B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                          Document Type
                        </label>
                        <div className="relative" ref={docTypeRef}>
                          <button
                            type="button"
                            onClick={() => setDocTypeOpen((o) => !o)}
                            onKeyDown={handleDocTypeKeyDown}
                            aria-haspopup="listbox"
                            aria-expanded={docTypeOpen}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#EDE5D8] bg-[#FAF9F6] text-xs text-[#292821] hover:border-[#C6A15B]/70 focus:outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/15 transition-all cursor-pointer text-left"
                          >
                            <span className="truncate">
                              {DOC_TYPE_OPTIONS.find((o) => o.value === docType)?.label || docType}
                            </span>
                            <svg
                              className={`w-3.5 h-3.5 text-[#C6A15B] shrink-0 transition-transform ${docTypeOpen ? 'rotate-180' : ''
                                }`}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                          {docTypeOpen && (
                            <ul
                              role="listbox"
                              className="absolute left-0 right-0 mt-1.5 rounded-xl border border-[#EDE5D8] bg-white shadow-lg py-1 z-30 max-h-56 overflow-y-auto"
                            >
                              {DOC_TYPE_OPTIONS.map((opt) => {
                                const selected = opt.value === docType;
                                return (
                                  <li key={opt.value} role="option" aria-selected={selected}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDocType(opt.value);
                                        setDocTypeOpen(false);
                                      }}
                                      className={`w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer ${selected
                                          ? 'bg-[#FAF6EC] text-[#292821] font-medium'
                                          : 'text-[#292821]/80 hover:bg-[#FAF9F6]'
                                        }`}
                                    >
                                      {opt.label}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                          File
                        </label>
                        <input
                          type="file"
                          required
                          onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                          className="w-full text-xs text-[#292821]/75 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#EDE5D8] file:bg-[#FAF9F6] file:text-xs file:font-medium file:text-[#292821] hover:file:border-[#C6A15B]"
                        />
                      </div>
                      <div className="sm:col-span-3 flex justify-end">
                        <button
                          type="submit"
                          disabled={uploading}
                          className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 disabled:opacity-50 transition-colors cursor-pointer border border-[#C6A15B]/30"
                        >
                          {uploading ? 'Uploading...' : 'Upload Document'}
                        </button>
                      </div>
                    </form>
                  </section>

                  <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#EDE5D8] flex items-center justify-between">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#C6A15B] font-medium">
                          Compliance Checklist
                        </p>
                        <h3 className="text-base font-medium text-[#292821] mt-0.5">
                          Required Compliance Documents
                        </h3>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
                          <tr>
                            <th className="px-5 py-3.5 font-medium">Document</th>
                            <th className="px-5 py-3.5 font-medium">File</th>
                            <th className="px-5 py-3.5 font-medium">Expiration</th>
                            <th className="px-5 py-3.5 font-medium text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDE5D8]">
                          {[
                            { type: 'CDL', label: "Commercial Driver's License (CDL)" },
                            { type: 'MEDICAL_CARD', label: 'Medical Certificate' },
                            { type: 'MVR', label: 'Motor Vehicle Record (MVR)' },
                            { type: 'ANNUAL_VIOLATIONS', label: 'Annual Certificate of Violations' },
                          ].map((req) => {
                            const found = data.documents.find(
                              (d) => String(d.docType || '').toUpperCase() === req.type
                            );
                            const st = String(found?.status || '').toUpperCase();
                            const badgeCls =
                              st === 'VERIFIED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : st === 'REJECTED'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200';
                            return (
                              <tr key={req.type} className="hover:bg-[#FAF9F6]/70 transition-colors text-xs">
                                <td className="px-5 py-3.5 font-medium text-[#292821]">{req.label}</td>
                                <td className="px-5 py-3.5 text-[#292821]/75">
                                  {found?.fileName || '—'}
                                </td>
                                <td className="px-5 py-3.5 text-[#292821]/75">
                                  {found?.expiryDate
                                    ? new Date(found.expiryDate).toLocaleDateString()
                                    : '—'}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <span
                                    className={`inline-flex px-2.5 py-0.5 rounded-full border font-medium ${badgeCls}`}
                                  >
                                    {found ? found.status : 'Missing'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {(activeTab === 'dashboard' || activeTab === 'laws') && (
            <section className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EDE5D8]">
                <h3 className="text-sm font-semibold text-[#292821]">Lessons &amp; Rule Updates</h3>
              </div>
              <div className="divide-y divide-[#EDE5D8]">
                {data.pendingLawUpdates.map((law) => (
                  <div key={law.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#292821]">{law.title}</p>
                      <p className="text-xs text-[#292821]/60">{law.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => acknowledgeLaw(law.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#292821] text-[#FAF9F6] text-xs font-medium cursor-pointer shrink-0"
                    >
                      Mark as Done
                    </button>
                  </div>
                ))}
                {data.pendingLawUpdates.length === 0 && (
                  <p className="px-5 py-8 text-center text-xs text-[#292821]/55">
                    All lessons and rule updates are completed.
                  </p>
                )}
              </div>
            </section>
          )}

          {activeTab === 'dashboard' && (
            <section className="rounded-xl border border-[#EDE5D8] bg-white p-4 sm:p-5 space-y-3 sm:space-y-4">
              <h3 className="text-sm font-semibold text-[#292821]">What You Need To Do</h3>
              <div className="divide-y divide-[#EDE5D8] text-xs">
                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
                  <span className="text-[#292821]">Upload your License &amp; Medical Certificate</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('documents')}
                    className="text-[#C6A15B] font-medium hover:underline cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    Go to My papers &rarr;
                  </button>
                </div>
                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
                  <span className="text-[#292821]">Complete your daily pre-trip vehicle check</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vehicle')}
                    className="text-[#C6A15B] font-medium hover:underline cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    Go to My record &rarr;
                  </button>
                </div>
                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
                  <span className="text-[#292821]">
                    Finish pending lessons ({data.pendingLawUpdates.length} left)
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('laws')}
                    className="text-[#C6A15B] font-medium hover:underline cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    Go to Lessons &rarr;
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'settings' && (
            <SettingsSection orgName={orgName} orgId={orgId} user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
