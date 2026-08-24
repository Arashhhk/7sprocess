"use client";

import { useAdminGuard } from "@/hooks/useAdminGuard";
import AdminShell from "@/components/admin/AdminShell";
import { AdminLanguageProvider } from "@/contexts/AdminLanguageContext";
import AdminTranslator from "@/components/admin/AdminTranslator";

export default function AdminLayout({ children }) {
  const { isAdmin, isChecking, isDemoViewer } = useAdminGuard();

  if (isChecking || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#d4b38a] border-t-transparent spin-slow" />
      </div>
    );
  }

  return (
    <AdminLanguageProvider>
      <AdminTranslator>
        <AdminShell isDemoViewer={isDemoViewer}>{children}</AdminShell>
      </AdminTranslator>
    </AdminLanguageProvider>
  );
}
