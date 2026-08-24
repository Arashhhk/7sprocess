"use client";

import { useCountdown } from "@/hooks/useCountdown";

export default function CountdownBadge({ targetDate, urgentThresholdMs, size = "sm" }) {
  const { label, isExpired, isUrgent } = useCountdown(targetDate, { urgentThresholdMs });

  if (isExpired) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-[10px] text-zinc-400 font-sans uppercase tracking-wider">
        Ended
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-sans uppercase tracking-wider ${
        size === "lg" ? "text-xs px-3 py-1.5" : "text-[10px]"
      } ${
        isUrgent
          ? "border-red-400/50 bg-red-400/10 text-red-300 pulse-glow"
          : "border-[#d4b38a]/40 bg-[#d4b38a]/10 text-[#d4b38a]"
      }`}
    >
      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
      </svg>
      {label}
    </span>
  );
}
