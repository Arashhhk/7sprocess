"use client";

import { useRouter } from "next/navigation";
import { Avatar, isRecentlyActive } from "@/components/club/MemberAvatarStack";

export default function ChatHeader({ otherMember, isTyping }) {
  const router = useRouter();
  const online = isRecentlyActive(otherMember?.lastLoginAt);

  return (
    <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-[#0c0c0c]/95 backdrop-blur-md flex-shrink-0">
      <button
        onClick={() => router.back()}
        className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-300 active:scale-95 transition"
      >
        <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <Avatar user={otherMember} size={9} showPresence />

      <div className="min-w-0 flex-1">
        <p className="text-white text-sm tit truncate">{otherMember?.name || "Chat"}</p>
        <p className="text-[10px] ni">
          {isTyping ? (
            <span className="text-[#d4b38a]">typing...</span>
          ) : (
            <span className={online ? "text-emerald-400" : "text-zinc-500"}>
              {online ? "Online" : "Offline"}
            </span>
          )}
        </p>
      </div>
    </header>
  );
}
