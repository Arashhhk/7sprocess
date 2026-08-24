"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/apiClient";

/**
 * Guards every /admin page. A real admin always passes immediately. A
 * non-admin (or logged-out visitor) is let through ONLY to look around,
 * and ONLY if Settings.adminDemoMode is on -- checked via a public,
 * unauthenticated endpoint (see /api/settings/admin-demo-mode) since this
 * check has to work for people who aren't logged in at all. Every
 * mutating request is still blocked server-side regardless (see
 * middleware/admin.middleware.js#requireAdmin) -- this hook only
 * controls whether the pages render, not what they're allowed to do.
 */
export function useAdminGuard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [demoMode, setDemoMode] = useState(null); // null = not checked yet

  const isRealAdmin = isAuthenticated && user?.role === "admin";

  useEffect(() => {
    if (isLoading || isRealAdmin) return;
    api
      .get("/api/settings/admin-demo-mode")
      .then((res) => setDemoMode(Boolean(res.data.adminDemoMode)))
      .catch(() => setDemoMode(false));
  }, [isLoading, isRealAdmin]);

  const isDemoViewer = !isRealAdmin && demoMode === true;
  const isAdmin = isRealAdmin || isDemoViewer;
  const isChecking = isLoading || (!isRealAdmin && demoMode === null);

  useEffect(() => {
    if (!isChecking && !isAdmin) {
      router.replace("/");
    }
  }, [isChecking, isAdmin, router]);

  return { user, isAdmin, isChecking, isDemoViewer };
}
