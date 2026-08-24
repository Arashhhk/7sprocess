"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/apiClient";
import { useInterval } from "@/hooks/useInterval";

const POLL_MS = 5_000;

/**
 * Drives the Order Screen: password gate, then the live queue with
 * Ready/Delivered actions. Auth state is inferred from whether the queue
 * request succeeds (401 -> locked) rather than a separate "am I logged
 * in" check, since Order Screen sessions are a plain httpOnly cookie, not
 * something the client otherwise has visibility into.
 */
export function useOrderScreen() {
  const [isUnlocked, setIsUnlocked] = useState(null); // null = not yet known
  const [queue, setQueue] = useState([]);
  const [storeName, setStoreName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [mode, setMode] = useState("screen");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loginError, setLoginError] = useState(null);
  const seenIds = useRef(new Set());
  const isFirstLoadRef = useRef(true);
  const [newlyArrived, setNewlyArrived] = useState(null); // order that should trigger a print

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/order-screen/queue");
      setIsUnlocked(true);
      setQueue(res.data.items);
      setStoreName(res.data.storeName);
      setCurrency(res.data.currency);
      setMode(res.data.mode);
      setError(null);

      // Detect brand-new orders for auto-print (Printer / Both modes).
      // First load just seeds the "seen" set -- no printing a backlog.
      const wasFirstLoad = isFirstLoadRef.current;
      isFirstLoadRef.current = false;
      res.data.items.forEach((order) => {
        if (!seenIds.current.has(order._id)) {
          seenIds.current.add(order._id);
          if (!wasFirstLoad) setNewlyArrived(order);
        }
      });
    } catch (err) {
      if (err.status === 401) {
        setIsUnlocked(false);
      } else {
        setError(err.message || "Failed to load the order queue");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useInterval(load, isUnlocked ? POLL_MS : null);

  const login = useCallback(async (password) => {
    setLoginError(null);
    try {
      await api.post("/api/order-screen/login", { password });
      seenIds.current = new Set();
      isFirstLoadRef.current = true;
      await load();
      return true;
    } catch (err) {
      setLoginError(err.message || "Incorrect password");
      return false;
    }
  }, [load]);

  const logout = useCallback(async () => {
    await api.post("/api/order-screen/logout").catch(() => {});
    setIsUnlocked(false);
    setQueue([]);
  }, []);

  const markReady = useCallback(
    async (orderId) => {
      await api.post(`/api/order-screen/orders/${orderId}/ready`);
      await load();
    },
    [load]
  );

  const markDelivered = useCallback(
    async (orderId) => {
      await api.post(`/api/order-screen/orders/${orderId}/delivered`);
      await load();
    },
    [load]
  );

  const clearNewlyArrived = useCallback(() => setNewlyArrived(null), []);

  return {
    isUnlocked,
    queue,
    storeName,
    currency,
    mode,
    isLoading,
    error,
    loginError,
    login,
    logout,
    markReady,
    markDelivered,
    refresh: load,
    newlyArrived,
    clearNewlyArrived,
  };
}
