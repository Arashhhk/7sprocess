"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/apiClient";

/**
 * Generic list-management hook shared by every Admin Panel table page.
 *
 *   const table = useAdminList("/api/admin/products", { limit: 20 });
 *   table.items, table.meta, table.isLoading, table.error
 *   table.page, table.setPage, table.searchInput, table.setSearchInput
 *   table.filters, table.setFilter(key, value), table.sort, table.setSort
 *   table.refresh()
 */
export function useAdminList(endpoint, { limit = 20, defaultSort = "-createdAt", defaultFilters = {} } = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(defaultSort);
  const [filters, setFilters] = useState(defaultFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const setFilter = useCallback((key, value) => {
    setPage(1);
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (value === undefined || value === "") delete next[key];
      return next;
    });
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    if (sort) params.set("sort", sort);
    if (search.trim()) params.set("q", search.trim());
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") params.set(k, v);
    });
    return params.toString();
  }, [page, limit, sort, search, filters]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get(`${endpoint}?${queryString}`)
      .then((res) => {
        if (cancelled) return;
        setItems(res.data);
        setMeta(res.meta || { total: res.data.length, totalPages: 1 });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load data");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [endpoint, queryString, reloadToken]);

  // Debounce search input so it doesn't refetch on every keystroke.
  const [searchInput, setSearchInput] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const refresh = useCallback(() => setReloadToken((t) => t + 1), []);

  return {
    items,
    meta,
    page,
    setPage,
    searchInput,
    setSearchInput,
    sort,
    setSort,
    filters,
    setFilter,
    isLoading,
    error,
    refresh,
  };
}
