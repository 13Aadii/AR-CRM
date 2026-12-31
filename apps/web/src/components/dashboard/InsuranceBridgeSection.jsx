import { useState } from 'react';
import TablePagination from './TablePagination';

export default function InsuranceBridgeSection({
  agents = [],
  coverages = [],
  onInviteAgent,
  onUploadPolicy,
  onRequestVerification,
}) {
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;
  return (
    <section className="space-y-6">
      {/* Top Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onInviteAgent}
          className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#C6A15B]/90 transition-colors cursor-pointer"
        >
          Invite Agent
        </button>
        <button
          type="button"
          onClick={onUploadPolicy}
          className="px-4 py-2 rounded-xl bg-white border border-[#EDE5D8] text-xs font-medium text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          Upload Policy PDF
        </button>
        <button
          type="button"
          onClick={onRequestVerification}
          className="px-4 py-2 rounded-xl bg-white border border-[#EDE5D8] text-xs font-medium text-[#292821] hover:border-[#C6A15B] transition-colors cursor-pointer"
        >
          Request Broker Verification
        </button>
      </div>

      {/* Agents / Brokers Grid */}
      {agents.length === 0 ? (
        <div className="rounded-xl border border-[#EDE5D8] bg-white p-8 text-center text-xs text-[#292821]/55">
          No insurance agents or brokers connected yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agents.map((agent) => (
            <div
              key={agent.id || agent.name}
              className="p-5 rounded-xl border border-[#EDE5D8] bg-white space-y-2 transition-all duration-200 hover:-translate-y-1 hover:rotate-[0.75deg] hover:shadow-md hover:border-[#C6A15B]/60"
            >
              <p className="text-sm font-semibold text-[#292821]">{agent.name}</p>
              <p className="text-xs text-[#292821]/60">{agent.company || '—'}</p>
              <div>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    String(agent.status || '').toLowerCase() === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {agent.status || 'Invited'}
                </span>
              </div>
              <p className="text-xs text-[#292821]/60 pt-1">
                Last contact: {agent.lastContact || '—'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Active Coverages Table */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EDE5D8]">
          <h3 className="text-sm font-semibold text-[#292821]">
            Active Coverages (PDF Extraction)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
              <tr>
                <th className="px-5 py-3.5 font-medium">Type</th>
                <th className="px-5 py-3.5 font-medium">Policy #</th>
                <th className="px-5 py-3.5 font-medium">Insurer</th>
                <th className="px-5 py-3.5 font-medium">Limit</th>
                <th className="px-5 py-3.5 font-medium">Exclusions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE5D8]">
              {coverages.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((c) => (
                <tr key={c.id || c.policyNumber} className="hover:bg-[#FAF9F6]/70 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-[#292821]">{c.type}</td>
                  <td className="px-5 py-3.5 text-[#292821]/80">{c.policyNumber || '—'}</td>
                  <td className="px-5 py-3.5 text-[#292821]/80">{c.insurer || '—'}</td>
                  <td className="px-5 py-3.5 text-[#292821]/80">{c.limit || '—'}</td>
                  <td className="px-5 py-3.5 text-xs text-[#C6A15B]">{c.exclusions || '—'}</td>
                </tr>
              ))}
              {coverages.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#292821]/55">
                    No policy coverages extracted yet. Upload a Policy PDF to populate coverages.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={page}
          totalItems={coverages.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </section>
  );
}
