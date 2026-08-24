"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

export function useInventorySummary() {
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get("/api/admin/inventory/summary");
      setSummary(res.data);
    } catch (err) {
      setError(err.message || "Failed to load inventory summary");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { summary, isLoading, error, refresh: load };
}

/** Lightweight product list for select dropdowns (restock/damaged/wasted forms). */
export function useProductOptions() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api
      .get("/api/admin/products?limit=100&sort=name")
      .then((res) => setProducts(res.data))
      .catch(() => {});
  }, []);

  return products;
}
