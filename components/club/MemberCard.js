"use client";

import { Avatar, isRecentlyActive } from "@/components/club/MemberAvatarStack";
import ChatRequestButton from "@/components/club/ChatRequestButton";

function presenceLabel(lastLoginAt) {
  if (isRecentlyActive(lastLoginAt)) return "Active now";
  if (!lastLoginAt) return "";
  const mins = Math.floor((Date.now() - new Date(lastLoginAt).getTime()) / 60_000);
  if (mins < 60) return `Active ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Active ${hours}h ago`;
  return `Active ${Math.floor(hours / 24)}d ago`;
}

/**
 * One other member currently inside the public Club room, with a
 * Send Request / Requested / Open Chat control depending on the caller's
 * relationship with them.
 */
export default function MemberCard({ member, onSendRequest, animateIndex = 0 }) {
  const { user, chatStatus, roomId } = member;

  return (
    <div
      className="animate-item flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3"
      style={{ animationDelay: `${animateIndex * 40}ms` }}
    >
      <Avatar user={user} size={10} showPresence />
      <div className="min-w-0 flex-1">
        <p className="text-white text-sm tit truncate">{user?.name}</p>
        <p className="text-zinc-500 text-[10px] ni">{presenceLabel(user?.lastLoginAt)}</p>
      </div>
      <ChatRequestButton
        chatStatus={chatStatus}
        roomId={roomId}
        onSendRequest={() => onSendRequest(user._id)}
      />
    </div>
  );
}
