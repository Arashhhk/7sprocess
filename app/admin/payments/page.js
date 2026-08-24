"use client";

import { useEffect, useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

export default function AdminPaymentsPage() {
  const table = useAdminList("/api/admin/payments", { limit: 20 });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/api/admin/payments/summary").then((res) => setStats(res.data)).catch(() => {});
  }, []);

  const columns = [
    { key: "order", label: "Order", render: (row) => row.order?.orderNumber || "—" },
    { key: "user", label: "Customer", render: (row) => row.user?.name || "—", mobile: true },
    { key: "provider", label: "Provider", render: (row) => <Badge tone="neutral">{row.provider}</Badge>, mobile: true },
    { key: "amount", label: "Amount", render: (row) => <span className="text-[#d4b38a] font-sans">{money(row.amount)}</span>, mobile: true },
    { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge>, mobile: true },
    { key: "createdAt", label: "Date", render: (row) => fmtDate(row.createdAt) },
  ];

  return (
    <div>
      <PageHeader title="Payments" subtitle="Revenue, successful/failed payments, and refunds" />

      {!stats ? (
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : (
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="Successful Payments" value={stats.paid?.count || 0} format="number" icon="card" tone="success" />
          <StatCard label="Revenue Collected" value={stats.paid?.total || 0} format="currency" icon="card" />
          <StatCard label="Failed Payments" value={stats.failed?.count || 0} format="number" icon="card" tone="danger" />
          <StatCard label="Refunded" value={stats.refunded?.total || 0} format="currency" icon="card" tone="warning" />
        </div>
      )}

      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "status",
            value: table.filters.status || "",
            onChange: (v) => table.setFilter("status", v),
            options: [
              { value: "", label: "All" },
              { value: "pending", label: "Pending" },
              { value: "paid", label: "Paid" },
              { value: "failed", label: "Failed" },
              { value: "refunded", label: "Refunded" },
            ],
          },
          {
            key: "provider",
            value: table.filters.provider || "",
            onChange: (v) => table.setFilter("provider", v),
            options: [
              { value: "", label: "All Providers" },
              { value: "cod", label: "Cash on Delivery" },
              { value: "stripe", label: "Stripe" },
            ],
          },
        ]}
      />
      <DataTable
        columns={columns}
        rows={table.items}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No payments yet"
        renderMobileTitle={(row) => row.order?.orderNumber || "Payment"}
        renderMobileSubtitle={(row) => row.user?.name}
        renderMobileMeta={(row) => <span className="text-[#d4b38a] font-sans text-sm">{money(row.amount)}</span>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </div>
  );
}
