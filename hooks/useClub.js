"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { useInterval } from "@/hooks/useInterval";

const POLL_MS = 10_000;

/**
 * Drives the Club page: the caller's own temporary access status (for the
 * countdown), and — while access is valid — the public room (other online
 * members, incoming chat requests, and open chats).
 */
export function useClub() {
  const [access, setAccess] = useState(null);
  const [room, setRoom] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/club");
      setAccess(res.data.access);
      setRoom(res.data.room);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load the Club");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Keeps the online-members list, incoming requests, and the access
  // countdown fresh, and automatically reflects expiry (server-side) —
  // same lightweight polling pattern used for chat rooms.
  useInterval(load, POLL_MS);

  const enterDemo = useCallback(async () => {
    setActionError(null);
    try {
      await api.post("/api/club/demo");
      await load();
      return true;
    } catch (err) {
      setActionError(err.message || "Could not enter Demo Mode");
      return false;
    }
  }, [load]);

  const sendRequest = useCallback(
    async (toUserId) => {
      setActionError(null);
      try {
        await api.post("/api/club/requests", { toUserId });
        await load();
        return true;
      } catch (err) {
        setActionError(err.message || "Could not send chat request");
        return false;
      }
    },
    [load]
  );

  const decideRequest = useCallback(
    async (requestId, decision) => {
      setActionError(null);
      try {
        const res = await api.patch(`/api/club/requests/${requestId}`, { decision });
        await load();
        return res.data;
      } catch (err) {
        setActionError(err.message || "Could not update the chat request");
        return null;
      }
    },
    [load]
  );

  return {
    access,
    room,
    isLoading,
    error,
    actionError,
    enterDemo,
    sendRequest,
    decideRequest,
    refresh: load,
  };
}
