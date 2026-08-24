export default function Pagination({ page, totalPages, onChange, total }) {
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 1);
  const end = Math.min(totalPages, start + 2);
  for (let p = start; p <= end; p += 1) pages.push(p);

  return (
    <div className="flex items-center justify-between px-4 lg:px-8 py-4 flex-wrap gap-3">
      {total !== undefined && <p className="text-xs text-zinc-500 font-sans">{total} total</p>}
      <div className="flex items-center gap-1.5 ml-auto">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="w-8 h-8 rounded-lg border border-white/10 text-zinc-400 flex items-center justify-center disabled:opacity-30 hover:border-[#d4b38a]/40 hover:text-[#d4b38a] transition-colors"
        >
          ‹
        </button>
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={`w-8 h-8 rounded-lg text-xs font-sans transition-colors ${
              p === page
                ? "bg-[#d4b38a] text-[#0c0c0c]"
                : "border border-white/10 text-zinc-400 hover:border-[#d4b38a]/40 hover:text-[#d4b38a]"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="w-8 h-8 rounded-lg border border-white/10 text-zinc-400 flex items-center justify-center disabled:opacity-30 hover:border-[#d4b38a]/40 hover:text-[#d4b38a] transition-colors"
        >
          ›
        </button>
      </div>
    </div>
  );
}
