"use client";

export default function SearchFilterBar({ searchValue, onSearchChange, searchPlaceholder = "Search...", filterGroups = [], showSearch = true }) {
  return (
    <div className="px-4 lg:px-8 pb-4 space-y-3">
      {showSearch && (
        <div className="relative max-w-sm">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full bg-zinc-900/60 border border-white/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#d4b38a]/50 transition-colors"
          />
        </div>
      )}

      {filterGroups.map((group) => (
        <div key={group.key} className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {group.options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => group.onChange(opt.value)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0 font-sans ${
                group.value === opt.value
                  ? "bg-[#d4b38a] text-[#0c0c0c]"
                  : "bg-zinc-800/50 text-zinc-300 border border-white/10 hover:bg-zinc-700/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
