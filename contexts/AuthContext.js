"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setAccessToken, ApiError } from "@/lib/apiClient";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // On first mount, try to silently restore a session from the httpOnly
  // refresh cookie (if the person is already logged in from a previous
  // visit) before anything in the app renders auth-gated content.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const refreshRes = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
        });
        const refreshBody = await refreshRes.json().catch(() => null);
        if (refreshRes.ok && refreshBody?.success) {
          setAccessToken(refreshBody.data.accessToken);
          if (!cancelled) setUser(refreshBody.data.user);
        }
      } catch {
        // Not logged in — that's fine, user stays null.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api.post("/api/auth/register", payload);
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Even if the network call fails, clear local state below.
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get("/api/auth/me");
      setUser(res.data);
      return res.data;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
      }
      return null;
    }
  }, []);

  const value = { user, isLoading, isAuthenticated: Boolean(user), login, register, logout, refreshUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
