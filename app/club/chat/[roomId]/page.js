"use client";

import { useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useChatRoom } from "@/hooks/useChatRoom";
import ChatHeader from "@/components/chat/ChatHeader";
import MessageBubble from "@/components/chat/MessageBubble";
import TypingIndicator from "@/components/chat/TypingIndicator";
import MessageComposer from "@/components/chat/MessageComposer";
import ChatExpiryBanner from "@/components/chat/ChatExpiryBanner";
import ChatSkeleton from "@/components/chat/ChatSkeleton";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";

export default function ChatRoomPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const {
    room,
    messages,
    otherMembers,
    isTypingOther,
    isLoading,
    error,
    hasExpired,
    sendMessage,
    pingTyping,
  } = useChatRoom(roomId, user?._id);

  const scrollRef = useRef(null);
  const prevMessageCountRef = useRef(0);

  // Auto-scroll to the latest message whenever new ones arrive.
  useEffect(() => {
    if (messages.length !== prevMessageCountRef.current) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      prevMessageCountRef.current = messages.length;
    }
  }, [messages.length]);

  useEffect(() => {
    if (hasExpired) {
      showToast({
        title: "Chat expired",
        description: "This private chat has ended. Returning to Club...",
        tone: "warning",
      });
    }
  }, [hasExpired, showToast]);

  const handleSend = async (payload) => {
    try {
      await sendMessage(payload);
    } catch (err) {
      showToast({ title: "Message not sent", description: err.message, tone: "error" });
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col bg-[#0c0c0c]">
        <ChatHeader otherMember={null} isTyping={false} />
        <ChatSkeleton />
      </div>
    );
  }

  if (error && !hasExpired) {
    return (
      <div className="h-screen flex flex-col bg-[#0c0c0c]">
        <ChatHeader otherMember={null} isTyping={false} />
        <ErrorState message={error} />
      </div>
    );
  }

  if (hasExpired) {
    return (
      <div className="h-screen flex flex-col bg-[#0c0c0c]">
        <ChatHeader otherMember={otherMembers[0]} isTyping={false} />
        <EmptyState
          icon={
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
            </svg>
          }
          title="This chat has expired"
          description="Taking you back to the Club..."
        />
      </div>
    );
  }

  const otherMember = otherMembers[0];

  return (
    <div className="h-screen flex flex-col bg-[#0c0c0c]">
      <ChatHeader otherMember={otherMember} isTyping={isTypingOther} />
      {room && <ChatExpiryBanner expiresAt={room.expiresAt} />}

      <div ref={scrollRef} className="flex-1 overflow-y-auto py-3 space-y-2">
        {messages.length === 0 ? (
          <EmptyState
            icon={
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z" />
              </svg>
            }
            title="Say hello!"
            description="This is the start of your private chat."
          />
        ) : (
          messages.map((message) => {
            const senderId = message.sender?._id ?? message.sender;
            const isMine = senderId === user?._id;
            const isSeen =
              isMine &&
              otherMember &&
              (message.readBy || []).some((r) => (r.user?._id ?? r.user ?? r) === otherMember._id);
            return <MessageBubble key={message._id} message={message} isMine={isMine} isSeen={isSeen} />;
          })
        )}
        {isTypingOther && <TypingIndicator name={otherMember?.name} />}
      </div>

      <MessageComposer disabled={hasExpired} onSend={handleSend} onTyping={pingTyping} />
    </div>
  );
}
