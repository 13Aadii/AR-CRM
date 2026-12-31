export default function StatCard({ label, value, icon }) {
  return (
    <div className="p-3.5 sm:p-5 rounded-xl border border-[#EDE5D8] bg-white flex items-start justify-between gap-2 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:rotate-[0.75deg] hover:shadow-md hover:border-[#C6A15B]/60">
      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#292821]/60 truncate">
          {label}
        </p>
        <p className="text-xl sm:text-2xl font-light text-[#292821] mt-1 sm:mt-2">{value}</p>
      </div>
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#FAF9F6] border border-[#EDE5D8] flex items-center justify-center text-[#C6A15B] shrink-0">
        {icon}
      </div>
    </div>
  );
}
