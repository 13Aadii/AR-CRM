import { useMemo, useState } from 'react';
import TablePagination from './TablePagination';

const WINDOWS = [7, 15, 30];

export default function ExpirationMatrixSection({ expiring = [], onResolve }) {
  const [daysWindow, setDaysWindow] = useState(30);
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());
  const PAGE_SIZE = 5;

  const rows = useMemo(() => {
    return expiring
      .map((d) => {
        const exp = d.expiryDate ? new Date(d.expiryDate) : null;
        const diffDays = exp
          ? Math.ceil((exp.getTime() - now) / (1000 * 60 * 60 * 24))
          : null;
        let status = 'Green';
        if (diffDays !== null) {
          if (diffDays <= 0) status = 'Red';
          else if (diffDays <= 15) status = 'Yellow';
        }
        return {
          id: d.id,
          requirement: d.docType || 'Compliance Document',
          asset: d.ownerType || 'Asset',
          expiration: exp ? exp.toLocaleDateString() : '—',
          days: diffDays,
          status,
          owner: 'Compliance Manager',
        };
      })
      .filter((r) => r.days === null || r.days <= daysWindow);
  }, [expiring, daysWindow]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {WINDOWS.map((w) => {
          const active = daysWindow === w;
          return (
            <button
              key={w}
              type="button"
              onClick={() => setDaysWindow(w)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#292821] text-[#FAF9F6] border-[#292821]'
                  : 'bg-white text-[#292821]/75 border-[#EDE5D8] hover:border-[#C6A15B]'
              }`}
            >
              {w} days
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
              <tr>
                <th className="px-5 py-3.5 font-medium">Requirement</th>
                <th className="px-5 py-3.5 font-medium">Asset</th>
                <th className="px-5 py-3.5 font-medium">Expiration</th>
                <th className="px-5 py-3.5 font-medium">Days</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Owner</th>
                <th className="px-5 py-3.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE5D8]">
              {rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((r) => (
                <tr key={r.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-[#292821]">{r.requirement}</td>
                  <td className="px-5 py-3.5 text-[#292821]/80">{r.asset}</td>
                  <td className="px-5 py-3.5 text-xs text-[#292821]/75">{r.expiration}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-red-600">
                    {r.days ?? '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        r.status === 'Red'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : r.status === 'Yellow'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#292821]/75">{r.owner}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onResolve?.(r.id)}
                      className="text-xs font-medium text-[#C6A15B] hover:underline cursor-pointer"
                    >
                      Resolve
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#292821]/55">
                    No compliance deadlines expiring within {daysWindow} days.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={page}
          totalItems={rows.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </section>
  );
}
