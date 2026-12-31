export default function TablePagination({ page, totalItems, pageSize = 5, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  return (
    <div className="px-5 py-3 bg-[#FAF9F6] border-t border-[#EDE5D8] flex items-center justify-between text-xs">
      <span className="text-[#292821]/60">
        Page {page} of {totalPages} &bull; {totalItems} total
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="px-3 py-1 rounded-lg border border-[#EDE5D8] bg-white text-[#292821] hover:border-[#C6A15B] disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="px-3 py-1 rounded-lg border border-[#EDE5D8] bg-white text-[#292821] hover:border-[#C6A15B] disabled:opacity-40 cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
