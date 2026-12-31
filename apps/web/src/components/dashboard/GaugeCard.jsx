export default function GaugeCard({ label, value = 0, tone = 'emerald' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor = tone === 'emerald' ? '#10B981' : '#C6A15B';
  const textColor = tone === 'emerald' ? 'text-emerald-700' : 'text-[#C6A15B]';

  return (
    <div className="p-3.5 sm:p-5 rounded-xl border border-[#EDE5D8] bg-white flex flex-col items-center justify-center text-center shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:rotate-[0.75deg] hover:shadow-md hover:border-[#C6A15B]/60">
      <div className="relative w-16 h-16 sm:w-24 sm:h-24 flex items-center justify-center">
        <svg className="w-16 h-16 sm:w-24 sm:h-24 -rotate-90" viewBox="0 0 88 88">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="#EDE5D8"
            strokeWidth="7"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className={`absolute text-sm sm:text-lg font-semibold ${textColor}`}>{clamped}%</span>
      </div>
      <p className="mt-2 sm:mt-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#292821]/70">
        {label}
      </p>
    </div>
  );
}
