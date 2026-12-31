import { useMemo } from 'react';
import StatCard from './StatCard';

export default function SafetySection({ members = [], orgId }) {
  const drivers = useMemo(() => {
    return members.filter((m) => {
      const role = String(m.role || '').toUpperCase();
      if (role !== 'DRIVER') return false;
      if (orgId && m.organizationId && m.organizationId !== orgId) return false;
      return true;
    });
  }, [members, orgId]);

  const scoredCount = useMemo(
    () => drivers.filter((d) => typeof d.safetyScore === 'number').length,
    [drivers]
  );

  const coachingList = useMemo(
    () =>
      drivers.filter(
        (d) => typeof d.safetyScore !== 'number' || d.safetyScore < 75
      ),
    [drivers]
  );

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium text-[#292821]">Safety &mdash; FMCSA Insights &amp; Coaching</h2>
        <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
          FMCSA Status: Clean
        </span>
      </div>

      {/* Top 3 Safety Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          label="Active Drivers"
          value={drivers.length}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Scored Drivers"
          value={scoredCount}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 20V10M18 20V4M6 20v-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <StatCard
          label="Violation Status"
          value="All OK"
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Driver Safety Scores */}
        <div className="rounded-2xl border border-[#EDE5D8] bg-white p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#292821]">Driver Safety Scores</h3>
            <span className="text-xs text-[#292821]/55">
              {drivers.length} {drivers.length === 1 ? 'driver' : 'drivers'}
            </span>
          </div>

          {drivers.length === 0 ? (
            <p className="py-6 text-xs text-[#292821]/55">No driver safety data updated.</p>
          ) : (
            <div className="space-y-4 max-h-64 overflow-y-auto pr-1 flex-1">
              {drivers.map((d) => {
                const name = d.user?.name || d.name || d.user?.email || 'Driver';
                const score = typeof d.safetyScore === 'number' ? d.safetyScore : 0;
                const barColor =
                  score >= 85 ? 'bg-emerald-500' : score >= 70 ? 'bg-[#C6A15B]' : 'bg-red-500';

                return (
                  <div key={d.id || name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#292821]">{name}</span>
                      <span className="font-semibold text-[#292821]">
                        {typeof d.safetyScore === 'number' ? score : 'No data updated'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EDE5D8] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Violation Patterns */}
        <div className="rounded-2xl border border-[#EDE5D8] bg-white p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-[#C6A15B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21.21 15.89A10 10 0 118 2.83M22 12A10 10 0 0012 2v10z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3 className="text-sm font-semibold text-[#292821]">Violation Patterns</h3>
          </div>

          <div className="flex flex-col items-center py-4 space-y-4">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="16"
                  strokeDasharray={circumference}
                  strokeDashoffset={0}
                />
              </svg>
              <span className="absolute text-lg font-semibold text-emerald-700">100%</span>
            </div>

            <div className="w-full pt-2 border-t border-[#EDE5D8] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-[#292821]">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Clean / No Violations
              </span>
              <span className="font-semibold text-emerald-700">100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Coaching & Action Queue */}
      <div className="rounded-2xl border border-[#EDE5D8] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#292821]">Coaching &amp; Safety Queue</h3>
          <span className="text-xs text-[#292821]/60">
            {coachingList.length} {coachingList.length === 1 ? 'driver' : 'drivers'}
          </span>
        </div>

        {coachingList.length === 0 ? (
          <p className="text-xs text-[#292821]/55">
            All drivers are in good standing. No coaching actions required.
          </p>
        ) : (
          <div className="divide-y divide-[#EDE5D8]">
            {coachingList.map((d) => {
              const name = d.user?.name || d.name || d.user?.email || 'Driver';
              const hasScore = typeof d.safetyScore === 'number';
              return (
                <div key={`coach-${d.id || name}`} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[#292821]">{name}</p>
                    <p className="text-[#292821]/60 mt-0.5">
                      {hasScore
                        ? `Score ${d.safetyScore} — Coaching recommended`
                        : 'No data updated — awaiting safety evaluation'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#EDE5D8] text-[#292821]/75">
                    {hasScore ? 'Needs Coaching' : 'Pending Data'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
