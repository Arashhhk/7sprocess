"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * chatStatus: "none" | "pending" | "chat_open"
 * Replaces the old JoinButton (joining a specific owned Club) with the
 * chat-request lifecycle used inside the shared public Club room.
 */
export default function ChatRequestButton({ chatStatus, roomId, onSendRequest, size = "md" }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paddingClass = size === "lg" ? "px-8 py-3.5 text-sm" : "px-5 py-2.5 text-xs";

  if (chatStatus === "chat_open") {
    return (
      <button
        onClick={() => router.push(`/club/chat/${roomId}`)}
        className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/40 text-emerald-300 ${paddingClass} tit uppercase tracking-wider hover:bg-emerald-400/20 active:scale-95 transition-all`}
      >
        Open Chat
      </button>
    );
  }

  if (chatStatus === "pending") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 text-amber-300 ${paddingClass} tit uppercase tracking-wider`}
      >
        Requested
      </span>
    );
  }

  const handleClick = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSendRequest();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={isSubmitting}
      className={`inline-flex items-center gap-1.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] ${paddingClass} tit uppercase tracking-wider hover:bg-[#c4a378] active:scale-95 transition-all disabled:opacity-70`}
    >
      {isSubmitting ? (
        <>
          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#0c0c0c] border-t-transparent spin-slow" />
          Sending
        </>
      ) : (
        "Send Request"
      )}
    </button>
  );
}
