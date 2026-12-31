import { useMemo, useState } from 'react';
import { API_BASE, apiFetch } from '../../services/api';
import StatCard from './StatCard';
import TablePagination from './TablePagination';

const CATEGORIES = ['All', 'Compliance', 'Safety', 'Insurance', 'Business'];

function ValidationBadge({ status }) {
  const s = String(status || 'Valid').toLowerCase();
  let cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s.includes('expir') && !s.includes('expired')) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (s.includes('expired') || s.includes('review') || s.includes('reject')) {
    cls = 'bg-red-50 text-red-700 border-red-200';
  }

  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {status || 'Valid'}
    </span>
  );
}

export default function DocumentsSection({
  documents = [],
  searchQuery = '',
  orgId = '',
  canVerify = false,
  onRefresh,
}) {
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [expiryInputs, setExpiryInputs] = useState({});

  const getExpiryValue = (doc) =>
    expiryInputs[doc.id] ??
    (doc.expiryDate ? new Date(doc.expiryDate).toISOString().slice(0, 10) : '');

  const handleVerify = async (doc, status) => {
    if (!orgId || !doc?.id) return;
    const exp = getExpiryValue(doc);
    if (status === 'VERIFIED' && !exp) return;
    setBusyId(doc.id);
    try {
      await apiFetch(`/api/orgs/${orgId}/compliance/documents/${doc.id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          expiryDate: exp || undefined,
        }),
      });
      onRefresh?.();
    } catch {
      // ignore
    } finally {
      setBusyId(null);
    }
  };
  const PAGE_SIZE = 5;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (category !== 'All' && String(d.category || '').toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      if (q) {
        const name = String(d.fileName || d.name || '').toLowerCase();
        const linked = String(d.linkedTo || '').toLowerCase();
        if (!name.includes(q) && !linked.includes(q)) return false;
      }
      return true;
    });
  }, [documents, category, searchQuery]);

  const pendingCount = useMemo(
    () =>
      documents.filter((d) =>
        String(d.validation || d.status || '').toLowerCase().includes('review')
      ).length,
    [documents]
  );

  return (
    <section className="space-y-6">
      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Files"
          value={documents.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Missing"
          value={0}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
            </svg>
          }
        />
        <StatCard
          label="Pending Review"
          value={pendingCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Linked Entities"
          value={new Set(documents.map((d) => d.linkedTo).filter(Boolean)).size}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#292821] text-[#FAF9F6] border-[#292821]'
                  : 'bg-white text-[#292821]/75 border-[#EDE5D8] hover:border-[#C6A15B]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Notice Banner */}
      <div className="px-4 py-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-800">
        Profile Incomplete: Driver profiles cannot go live until a valid Medical Certificate is attached.
      </div>

      {/* Documents Table */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
              <tr>
                <th className="px-5 py-3.5 font-medium">File</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium">Linked To</th>
                <th className="px-5 py-3.5 font-medium">Validation</th>
                <th className="px-5 py-3.5 font-medium">Expiration</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE5D8]">
              {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((doc) => {
                const expVal = getExpiryValue(doc);
                return (
                <tr key={doc.id || doc.fileName} className="hover:bg-[#FAF9F6]/70 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-[#292821]">
                    {doc.fileName || doc.name}
                  </td>
                  <td className="px-5 py-3.5 text-[#292821]/80">{doc.category || doc.docType || '—'}</td>
                  <td className="px-5 py-3.5 text-[#292821]/80">
                    {doc.linkedTo || doc.driver?.name || doc.truck?.unitNumber || '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <ValidationBadge status={doc.validation || doc.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#292821]/75">
                    {doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {orgId && doc.id && (
                        <a
                          href={`${API_BASE}/api/orgs/${orgId}/compliance/documents/${doc.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                          title="View PDF"
                          aria-label="View PDF"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#EDE5D8] bg-white text-[#292821] hover:border-[#C6A15B] hover:bg-[#FAF6EC] transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </a>
                      )}
                      {canVerify && doc.id && (
                        <>
                          <div className="relative inline-flex items-center">
                            {!expVal && (
                              <span className="pointer-events-none absolute left-2.5 text-[11px] text-[#292821]/55">
                                Expiration Date
                              </span>
                            )}
                            <input
                              type="date"
                              title="Expiration Date (required to accept)"
                              aria-label="Expiration Date"
                              value={expVal}
                              onChange={(e) =>
                                setExpiryInputs((prev) => ({ ...prev, [doc.id]: e.target.value }))
                              }
                              className={`w-36 px-2 py-1 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-[11px] focus:outline-none focus:border-[#C6A15B] ${
                                !expVal ? 'text-transparent' : 'text-[#292821]'
                              }`}
                            />
                          </div>
                          <button
                            type="button"
                            disabled={busyId === doc.id || doc.status === 'VERIFIED' || !expVal}
                            title={!expVal ? 'Enter expiration date first' : 'Accept document'}
                            onClick={() => handleVerify(doc, 'VERIFIED')}
                            className="px-2 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-[11px] font-medium text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={busyId === doc.id || doc.status === 'REJECTED'}
                            onClick={() => handleVerify(doc, 'REJECTED')}
                            className="px-2 py-1 rounded-lg border border-red-200 bg-red-50 text-[11px] font-medium text-red-700 hover:bg-red-600 hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#292821]/55">
                    {searchQuery ? 'No matching documents found.' : 'No documents uploaded yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </section>
  );
}
