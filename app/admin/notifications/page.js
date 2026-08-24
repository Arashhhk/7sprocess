"use client";

import { useAdminList } from "@/hooks/useAdminList";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

const TYPE_TONE = { order: "gold", club: "info", system: "warning", promotion: "success" };

export default function AdminNotificationsPage() {
  const table = useAdminList("/api/notifications", { limit: 30 });

  const markAllRead = async () => {
    await api.patch("/api/notifications");
    table.refresh();
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="New orders, new users, inventory alerts, payment alerts, and Club reports"
        actions={
          <button onClick={markAllRead} className="px-4 py-2 rounded-full border border-white/10 text-zinc-300 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors">
            Mark all read
          </button>
        }
      />

      <div className="px-4 lg:px-8 space-y-2">
        {table.isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : table.error ? (
          <ErrorState message={table.error} onRetry={table.refresh} />
        ) : table.items.length === 0 ? (
          <EmptyState title="You're all caught up" description="No notifications right now." />
        ) : (
          table.items.map((n) => (
            <div
              key={n._id}
              className={`rounded-xl border px-4 py-3 flex items-start justify-between gap-3 ${
                n.isRead ? "border-white/5 bg-zinc-900/30" : "border-[#d4b38a]/20 bg-[#d4b38a]/5"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone={TYPE_TONE[n.type] || "neutral"}>{n.type}</Badge>
                  {!n.isRead && <span className="w-1.5 h-1.5 rounded-full bg-[#d4b38a]" />}
                </div>
                <p className="text-white text-sm">{n.title}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{n.message}</p>
              </div>
              <span className="text-zinc-600 text-[11px] flex-shrink-0">{fmtDate(n.createdAt)}</span>
            </div>
          ))
        )}
      </div>
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </div>
  );
}
