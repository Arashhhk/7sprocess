"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

export function useDashboardData() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [dashboard, sales, revenue, users, products] = await Promise.all([
        api.get("/api/admin/dashboard"),
        api.get("/api/admin/analytics/sales"),
        api.get("/api/admin/analytics/revenue"),
        api.get("/api/admin/analytics/users"),
        api.get("/api/admin/analytics/products?limit=8"),
      ]);
      setData({
        stats: dashboard.data,
        sales: sales.data,
        revenue: revenue.data,
        userGrowth: users.data.userGrowthByDay,
        productPopularity: products.data,
      });
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, refresh: load };
}
