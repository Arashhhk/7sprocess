"use client";

import { useCountdown } from "@/hooks/useCountdown";

export default function ChatExpiryBanner({ expiresAt }) {
  const { label, isUrgent, isExpired } = useCountdown(expiresAt, { urgentThresholdMs: 2 * 60_000 });

  if (isExpired) return null;

  return (
    <div
      className={`mx-4 mt-2 mb-1 rounded-xl px-3.5 py-2 flex items-center justify-between text-[11px] tit uppercase tracking-wide ${
        isUrgent
          ? "bg-red-400/10 border border-red-400/40 text-red-300"
          : "bg-[#d4b38a]/10 border border-[#d4b38a]/30 text-[#d4b38a]"
      }`}
    >
      <span className="flex items-center gap-1.5 normal-case tracking-normal font-normal">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
        </svg>
        {isUrgent ? "This chat is expiring soon" : "Private chat"}
      </span>
      <span className={isUrgent ? "pulse-glow rounded-full px-2 py-0.5" : ""}>{label}</span>
    </div>
  );
}
