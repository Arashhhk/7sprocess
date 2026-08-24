"use client";

import { useRouter } from "next/navigation";
import { useAdminList } from "@/hooks/useAdminList";
import PageHeader from "@/components/admin/PageHeader";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";

function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "", label: "All payments" },
  { value: "pending", label: "Payment pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const table = useAdminList("/api/admin/orders", { limit: 20 });

  const columns = [
    {
      key: "orderNumber",
      label: "Order",
      render: (row) => (
        <div>
          <p className="text-white text-sm">{row.orderNumber}</p>
          <p className="text-zinc-500 text-xs">{row.user?.name}</p>
        </div>
      ),
    },
    { key: "total", label: "Total", render: (row) => <span className="text-[#d4b38a] font-sans">{money(row.total)}</span>, mobile: true },
    { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge>, mobile: true },
    { key: "paymentStatus", label: "Payment", render: (row) => <Badge>{row.paymentStatus}</Badge>, mobile: true },
    { key: "createdAt", label: "Date", render: (row) => fmtDate(row.createdAt), mobile: true },
  ];

  return (
    <div>
      <PageHeader 
        title="Orders" 
        subtitle={`${table.meta.total} orders — search, filter, and reopen order history`}
        actions={
          <button
            onClick={() => router.push("/admin/orders/create-demo")}
            className="px-4 py-2 rounded-full border border-[#d4b38a]/50 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors"
          >
            Create Demo Order
          </button>
        }
      />
      <SearchFilterBar
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Order #, customer name, or phone..."
        filterGroups={[
          {
            key: "status",
            value: table.filters.status || "",
            onChange: (v) => table.setFilter("status", v),
            options: STATUS_OPTIONS,
          },
          {
            key: "paymentStatus",
            value: table.filters.paymentStatus || "",
            onChange: (v) => table.setFilter("paymentStatus", v),
            options: PAYMENT_STATUS_OPTIONS,
          },
        ]}
      />
      <div className="px-4 lg:px-8 pb-4 flex items-center gap-2">
        <input
          type="date"
          value={table.filters.dateFrom || ""}
          onChange={(e) => table.setFilter("dateFrom", e.target.value)}
          className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
        />
        <span className="text-zinc-600 text-xs">to</span>
        <input
          type="date"
          value={table.filters.dateTo || ""}
          onChange={(e) => table.setFilter("dateTo", e.target.value)}
          className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
        />
        {(table.filters.dateFrom || table.filters.dateTo) && (
          <button
            onClick={() => {
              table.setFilter("dateFrom", "");
              table.setFilter("dateTo", "");
            }}
            className="text-zinc-500 text-xs hover:text-white transition-colors"
          >
            Clear dates
          </button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={table.items}
        onRowClick={(row) => router.push(`/admin/orders/${row._id}`)}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No orders found"
        renderMobileTitle={(row) => row.orderNumber}
        renderMobileSubtitle={(row) => row.user?.name}
        renderMobileMeta={(row) => <span className="text-[#d4b38a] font-sans text-sm">{money(row.total)}</span>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </div>
  );
}
