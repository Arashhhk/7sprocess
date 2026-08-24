"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

export function useCustomerProfile(userId) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get(`/api/admin/users/${userId}/profile`);
      setProfile(res.data);
    } catch (err) {
      setError(err.message || "Failed to load customer");
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const setRole = useCallback(
    async (role) => {
      await api.patch(`/api/admin/users/${userId}`, { role });
      await load();
    },
    [userId, load]
  );

  const setActive = useCallback(
    async (isActive) => {
      await api.patch(`/api/admin/users/${userId}`, { isActive });
      await load();
    },
    [userId, load]
  );

  const suspend = useCallback(
    async ({ reason, until }) => {
      await api.post(`/api/admin/users/${userId}/suspend`, { reason, until });
      await load();
    },
    [userId, load]
  );

  const ban = useCallback(
    async (reason) => {
      await api.post(`/api/admin/users/${userId}/ban`, { reason });
      await load();
    },
    [userId, load]
  );

  const reactivate = useCallback(async () => {
    await api.post(`/api/admin/users/${userId}/reactivate`);
    await load();
  }, [userId, load]);

  const remove = useCallback(async () => {
    await api.delete(`/api/admin/users/${userId}`);
    await load();
  }, [userId, load]);

  return { profile, isLoading, error, refresh: load, setRole, setActive, suspend, ban, reactivate, remove };
}
