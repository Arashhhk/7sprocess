"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

/** Customer's own order history (paginated, newest first). */
export function useMyOrders() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const load = useCallback(async (targetPage = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/orders?page=${targetPage}&limit=10&sort=-createdAt`);
      if (targetPage === 1) {
        setOrders(res.data);
      } else {
        setOrders((prev) => [...prev, ...res.data]);
      }
      setHasMore(res.meta ? targetPage * res.meta.limit < res.meta.total : false);
      setPage(targetPage);
    } catch (err) {
      setError(err.message || "Failed to load your orders");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) load(page + 1);
  }, [isLoading, hasMore, page, load]);

  return { orders, isLoading, error, hasMore, loadMore, refresh: () => load(1) };
}
