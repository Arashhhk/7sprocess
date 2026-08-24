"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

export function useAdminOrder(orderId) {
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get(`/api/admin/orders/${orderId}`);
      setOrder(res.data);
    } catch (err) {
      setError(err.message || "Failed to load order");
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = useCallback(
    async (status, note) => {
      await api.patch(`/api/admin/orders/${orderId}`, { status, note });
      await load();
    },
    [orderId, load]
  );

  const markPaid = useCallback(async () => {
    await api.post(`/api/admin/orders/${orderId}/mark-paid`);
    await load();
  }, [orderId, load]);

  const refund = useCallback(
    async (reason) => {
      await api.post(`/api/admin/orders/${orderId}/refund`, { reason });
      await load();
    },
    [orderId, load]
  );

  const restore = useCallback(async () => {
    await api.post(`/api/admin/orders/${orderId}/restore`);
    await load();
  }, [orderId, load]);

  return { order, isLoading, error, refresh: load, updateStatus, markPaid, refund, restore };
}
