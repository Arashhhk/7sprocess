"use client";

import { useRouter } from "next/navigation";
import { useAdminList } from "@/hooks/useAdminList";
import PageHeader from "@/components/admin/PageHeader";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import { Avatar } from "@/components/club/MemberAvatarStack";

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
}

export default function AdminCustomersPage() {
  const router = useRouter();
  const table = useAdminList("/api/admin/users", { limit: 20, defaultSort: "-createdAt" });

  const columns = [
    {
      key: "name",
      label: "Customer",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar user={row} size={8} />
          <div>
            <p className="text-white text-sm">{row.name}</p>
            <p className="text-zinc-500 text-xs">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: "role", label: "Role", render: (row) => <Badge tone={row.role === "admin" ? "gold" : "neutral"}>{row.role}</Badge>, mobile: true },
    { key: "status", label: "Status", render: (row) => <Badge>{row.accountStatus}</Badge>, mobile: true },
    { key: "createdAt", label: "Registered", render: (row) => fmtDate(row.createdAt), mobile: true },
    { key: "lastLoginAt", label: "Last Login", render: (row) => fmtDate(row.lastLoginAt), mobile: true },
  ];

  return (
    <div>
      <PageHeader title="Customers" subtitle={`${table.meta.total} registered accounts`} />
      <SearchFilterBar
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search name or email..."
        filterGroups={[
          {
            key: "role",
            value: table.filters.role || "",
            onChange: (v) => table.setFilter("role", v),
            options: [
              { value: "", label: "All Roles" },
              { value: "user", label: "Customers" },
              { value: "admin", label: "Admins" },
            ],
          },
          {
            key: "accountStatus",
            value: table.filters.accountStatus || "",
            onChange: (v) => table.setFilter("accountStatus", v),
            options: [
              { value: "", label: "All Statuses" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
              { value: "banned", label: "Banned" },
            ],
          },
        ]}
      />
      <DataTable
        columns={columns}
        rows={table.items}
        onRowClick={(row) => router.push(`/admin/customers/${row._id}`)}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No customers found"
        emptyDescription="Try a different search or filter."
        renderMobileTitle={(row) => row.name}
        renderMobileSubtitle={(row) => row.email}
        renderMobileMeta={(row) => <Badge>{row.accountStatus}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </div>
  );
}
