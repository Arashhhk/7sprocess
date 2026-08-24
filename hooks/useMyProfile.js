"use client";

import { useCallback } from "react";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Self-service profile management for the logged-in customer: update
 * name/phone, change password, and manage their own saved addresses.
 * Distinct from hooks/useCustomerProfile.js, which is the ADMIN-side hook
 * for viewing/managing OTHER users' accounts.
 */
export function useMyProfile() {
  const { user, refreshUser } = useAuth();

  const updateProfile = useCallback(
    async ({ name, phone }) => {
      await api.patch("/api/auth/me", { name, phone });
      await refreshUser();
    },
    [refreshUser]
  );

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    await api.patch("/api/auth/me/password", { currentPassword, newPassword });
  }, []);

  const addAddress = useCallback(
    async (address) => {
      await api.post("/api/auth/me/addresses", address);
      await refreshUser();
    },
    [refreshUser]
  );

  const removeAddress = useCallback(
    async (addressId) => {
      await api.delete(`/api/auth/me/addresses/${addressId}`);
      await refreshUser();
    },
    [refreshUser]
  );

  return { user, updateProfile, changePassword, addAddress, removeAddress };
}
