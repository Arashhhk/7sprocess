"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminLanguage } from "@/contexts/AdminLanguageContext";
import { ADMIN_NAV_SECTIONS } from "@/components/admin/adminNav";
import AdminIcon from "@/components/admin/AdminIcon";

function NavLink({ item, pathname, onNavigate }) {
  const isActive = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
        isActive
          ? "bg-[#d4b38a]/15 text-[#d4b38a] border border-[#d4b38a]/30"
          : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
      }`}
    >
      <AdminIcon name={item.icon} className="w-[18px] h-[18px] flex-shrink-0" />
      <span className="font-sans">{item.label}</span>
    </Link>
  );
}

function NavContent({ pathname, onNavigate }) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {ADMIN_NAV_SECTIONS.map((section) => (
        <div key={section.label}>
          <p className="px-3.5 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">
            {section.label}
          </p>
          <div className="space-y-1">
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function AdminShell({ children, isDemoViewer = false }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { locale, toggleLocale } = useAdminLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the mobile drawer automatically on route change.
  useEffect(() => setDrawerOpen(false), [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#0c0c0c] text-white flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 flex-col border-r border-white/5 bg-zinc-950/60">
        <div className="px-5 pt-6 pb-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#d4b38a]/15 border border-[#d4b38a]/40 flex items-center justify-center">
            <span className="font-sans text-[#d4b38a] text-sm">MC</span>
          </div>
          <div>
            <p className="font-sans text-white text-sm leading-tight">Moon Coffee</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-sans">Admin</p>
          </div>
        </div>
        <NavContent pathname={pathname} />
        <div className="p-3 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-red-400 hover:bg-red-400/5 transition-colors"
          >
            <AdminIcon name="logout" className="w-[18px] h-[18px]" />
            <span className="font-sans">Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[80vw] h-full bg-[#0c0c0c] border-r border-white/10 flex flex-col animate-item">
            <div className="px-5 pt-6 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#d4b38a]/15 border border-[#d4b38a]/40 flex items-center justify-center">
                  <span className="font-sans text-[#d4b38a] text-sm">MC</span>
                </div>
                <div>
                  <p className="font-sans text-white text-sm leading-tight">Moon Coffee</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-sans">Admin</p>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full border border-zinc-700 text-zinc-400"
              >
                <AdminIcon name="close" className="w-4 h-4" />
              </button>
            </div>
            <NavContent pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            <div className="p-3 border-t border-white/5">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-red-400 transition-colors"
              >
                <AdminIcon name="logout" className="w-[18px] h-[18px]" />
                <span className="font-sans">Log out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between gap-3 px-4 lg:px-8 h-16 flex-shrink-0 border-b border-white/5 bg-[#0c0c0c]/80 backdrop-blur-xl sticky top-0 z-40">
          <button
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-300"
          >
            <AdminIcon name="menu" className="w-[18px] h-[18px]" />
          </button>

          <div className="hidden lg:block" />

          <div className="flex items-center gap-3">
            <button
              onClick={toggleLocale}
              className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:text-[#d4b38a] hover:border-[#d4b38a]/40 transition-colors text-[11px] font-sans font-medium"
              title={locale === "en" ? "Switch to Persian" : "Switch to English"}
            >
              {locale === "en" ? "FA" : "EN"}
            </button>
            <Link
              href="/admin/notifications"
              className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:text-[#d4b38a] hover:border-[#d4b38a]/40 transition-colors"
            >
              <AdminIcon name="bell" className="w-[18px] h-[18px]" />
            </Link>
            <div className="flex items-center gap-2 pl-2 border-l border-white/10">
              <div className="w-8 h-8 rounded-full bg-[#d4b38a]/20 border border-[#d4b38a]/40 flex items-center justify-center">
                <span className="text-[#d4b38a] text-xs font-sans">{user?.name?.[0]?.toUpperCase() || "A"}</span>
              </div>
              <span className="hidden sm:block text-xs text-zinc-300 font-sans max-w-[120px] truncate">
                {user?.name}
              </span>
            </div>
          </div>
        </header>

        {isDemoViewer && (
          <div className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-xs font-sans">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <span>Live demo — you're viewing real data, but nothing here can be changed or saved.</span>
          </div>
        )}

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
