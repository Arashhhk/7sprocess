"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

/** Customer's saved favorite products. */
export function useFavorites() {
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/favorites?limit=100");
      setFavorites(res.data);
    } catch (err) {
      setError(err.message || "Failed to load favorites");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = useCallback(async (productId) => {
    await api.post("/api/favorites", { productId });
    await load();
  }, [load]);

  const remove = useCallback(async (productId) => {
    await api.delete(`/api/favorites/${productId}`);
    setFavorites((prev) => prev.filter((f) => f.product?._id !== productId));
  }, []);

  const isFavorite = useCallback(
    (productId) => favorites.some((f) => f.product?._id === productId),
    [favorites]
  );

  return { favorites, isLoading, error, refresh: load, add, remove, isFavorite };
}
