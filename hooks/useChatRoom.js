"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/apiClient";
import { useInterval } from "@/hooks/useInterval";

const POLL_MS = 2500;
const TYPING_PING_MS = 2000;

export function useChatRoom(roomId, currentUserId) {
  const router = useRouter();
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUserIds, setTypingUserIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasExpired, setHasExpired] = useState(false);

  const lastMessageTimeRef = useRef(null);
  const lastTypingPingRef = useRef(0);
  const hasMarkedReadRef = useRef(false);

  const poll = useCallback(
    async (since) => {
      try {
        const query = since ? `?since=${encodeURIComponent(since)}` : "";
        const res = await api.get(`/api/club/chat/${roomId}/poll${query}`);
        const { room: roomData, messages: newMessages, typingUserIds: typingIds } = res.data;

        setRoom(roomData);
        setTypingUserIds(typingIds);

        if (newMessages.length) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m._id));
            const merged = [...prev, ...newMessages.filter((m) => !existingIds.has(m._id))];
            return merged;
          });
          lastMessageTimeRef.current = newMessages[newMessages.length - 1].createdAt;

          // New messages from someone else arrived — mark them read.
          const fromOthers = newMessages.some((m) => (m.sender?._id ?? m.sender) !== currentUserId);
          if (fromOthers) {
            api.post(`/api/club/chat/${roomId}/read`).catch(() => {});
          }
        }

        return roomData;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setHasExpired(true);
        }
        throw err;
      }
    },
    [roomId, currentUserId]
  );

  // Initial load.
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const roomData = await poll(null);
        if (!cancelled && roomData && !hasMarkedReadRef.current) {
          hasMarkedReadRef.current = true;
          api.post(`/api/club/chat/${roomId}/read`).catch(() => {});
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load this chat");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Ongoing polling.
  useInterval(() => {
    if (hasExpired) return;
    poll(lastMessageTimeRef.current).catch(() => {});
  }, hasExpired ? null : POLL_MS);

  // Auto-leave the room once expired.
  useEffect(() => {
    if (!hasExpired) return;
    const timer = setTimeout(() => router.push("/club"), 2500);
    return () => clearTimeout(timer);
  }, [hasExpired, router]);

  const sendMessage = useCallback(
    async ({ content, imageUrl }) => {
      const tempId = `temp-${Date.now()}`;
      const optimisticMessage = {
        _id: tempId,
        content: content || "",
        imageUrl: imageUrl || null,
        sender: { _id: currentUserId },
        createdAt: new Date().toISOString(),
        isPending: true,
      };
      setMessages((prev) => [...prev, optimisticMessage]);

      try {
        const res = await api.post(`/api/club/chat/${roomId}`, { content, imageUrl });
        setMessages((prev) => prev.map((m) => (m._id === tempId ? res.data : m)));
        lastMessageTimeRef.current = res.data.createdAt;
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m._id === tempId ? { ...m, isPending: false, isFailed: true } : m))
        );
        throw err;
      }
    },
    [roomId, currentUserId]
  );

  const pingTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingPingRef.current < TYPING_PING_MS) return;
    lastTypingPingRef.current = now;
    api.patch(`/api/club/chat/${roomId}/typing`).catch(() => {});
  }, [roomId]);

  const otherMembers = (room?.members || []).filter((m) => m._id !== currentUserId);
  const isTypingOther = typingUserIds.length > 0;

  return {
    room,
    messages,
    otherMembers,
    isTypingOther,
    isLoading,
    error,
    hasExpired,
    sendMessage,
    pingTyping,
  };
}
