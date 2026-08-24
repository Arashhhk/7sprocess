"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/club/MemberAvatarStack";
import EmptyState from "@/components/common/EmptyState";

function RequestRow({ request, onDecide }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null); // "accept" | "reject" | null

  const decide = async (decision) => {
    setBusy(decision);
    try {
      const result = await onDecide(request._id, decision);
      if (decision === "accept" && result?.chatRoom?._id) {
        router.push(`/club/chat/${result.chatRoom._id}`);
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3">
      <Avatar user={request.fromUser} size={9} />
      <div className="min-w-0 flex-1">
        <p className="text-white text-sm tit truncate">{request.fromUser?.name}</p>
        <p className="text-zinc-500 text-[10px] ni">wants to chat</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => decide("reject")}
          disabled={busy !== null}
          className="w-8 h-8 rounded-full border border-red-400/40 text-red-300 flex items-center justify-center hover:bg-red-400/10 transition-colors disabled:opacity-50"
        >
          {busy === "reject" ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-red-300 border-t-transparent spin-slow" />
          ) : (
            "✕"
          )}
        </button>
        <button
          onClick={() => decide("accept")}
          disabled={busy !== null}
          className="w-8 h-8 rounded-full bg-[#d4b38a] text-[#0c0c0c] flex items-center justify-center hover:bg-[#c4a378] transition-colors disabled:opacity-50"
        >
          {busy === "accept" ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#0c0c0c] border-t-transparent spin-slow" />
          ) : (
            "✓"
          )}
        </button>
      </div>
    </div>
  );
}

/** Incoming chat requests inside the Club room, awaiting Accept/Reject. */
export default function ClubRequestsPanel({ requests, onDecide }) {
  if (!requests.length) {
    return <EmptyState title="No pending requests" description="When someone wants to chat, they'll show up here." />;
  }

  return (
    <div className="space-y-2.5">
      {requests.map((r) => (
        <RequestRow key={r._id} request={r} onDecide={onDecide} />
      ))}
    </div>
  );
}
