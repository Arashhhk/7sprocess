"use client";

/** Simple client-side search over the public Club room's member list. */
export default function MemberSearchBar({ search, onSearchChange }) {
  return (
    <div className="relative px-4">
      <svg
        className="absolute left-7 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
      </svg>
      <input
        type="text"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search members..."
        className="w-full bg-zinc-900/60 border border-white/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#d4b38a]/50 transition-colors"
      />
    </div>
  );
}
