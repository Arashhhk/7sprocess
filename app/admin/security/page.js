"use client";

import { useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import PageHeader from "@/components/admin/PageHeader";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import SearchFilterBar from "@/components/admin/SearchFilterBar";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function AuditLogTab() {
  const table = useAdminList("/api/admin/audit-logs", { limit: 25 });

  const columns = [
    { key: "admin", label: "Admin", render: (row) => row.admin?.name || row.actorLabel || "—" },
    { key: "action", label: "Action", render: (row) => <span className="text-[#d4b38a] text-xs">{row.action}</span>, mobile: true },
    { key: "target", label: "Target", render: (row) => <span className="text-zinc-400 text-xs">{row.targetType}</span>, mobile: true },
    { key: "ip", label: "IP", render: (row) => row.ip || "—" },
    { key: "createdAt", label: "When", render: (row) => fmtDate(row.createdAt), mobile: true },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={table.items}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No admin actions logged yet"
        renderMobileTitle={(row) => row.action}
        renderMobileSubtitle={(row) => row.admin?.name}
        renderMobileMeta={(row) => <span className="text-zinc-500 text-xs">{fmtDate(row.createdAt)}</span>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </>
  );
}

function LoginHistoryTab() {
  const table = useAdminList("/api/admin/login-history", { limit: 25 });

  const columns = [
    { key: "user", label: "User", render: (row) => row.user?.name || "—" },
    { key: "email", label: "Email", render: (row) => row.user?.email || "—", mobile: true },
    { key: "success", label: "Result", render: (row) => <Badge tone={row.success ? "success" : "danger"}>{row.success ? "success" : row.reason || "failed"}</Badge>, mobile: true },
    { key: "ip", label: "IP", render: (row) => row.ip || "—" },
    { key: "createdAt", label: "When", render: (row) => fmtDate(row.createdAt), mobile: true },
  ];

  return (
    <>
      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "success",
            value: table.filters.success ?? "",
            onChange: (v) => table.setFilter("success", v),
            options: [
              { value: "", label: "All" },
              { value: "true", label: "Successful" },
              { value: "false", label: "Failed" },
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
        emptyTitle="No login history yet"
        renderMobileTitle={(row) => row.user?.name || "Unknown"}
        renderMobileSubtitle={(row) => row.ip}
        renderMobileMeta={(row) => <Badge tone={row.success ? "success" : "danger"}>{row.success ? "success" : "failed"}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />
    </>
  );
}

export default function AdminSecurityPage() {
  const [tab, setTab] = useState("audit");

  return (
    <div>
      <PageHeader title="Security" subtitle="Every admin action, and platform-wide login history" />
      <div className="px-4 lg:px-8 mb-4">
        <div className="inline-flex rounded-full bg-zinc-900/60 border border-white/10 p-1">
          {["audit", "logins"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-full text-xs font-sans uppercase tracking-wider transition-colors ${tab === t ? "bg-[#d4b38a] text-[#0c0c0c]" : "text-zinc-400"}`}
            >
              {t === "audit" ? "Audit Log" : "Login History"}
            </button>
          ))}
        </div>
      </div>
      {tab === "audit" ? <AuditLogTab /> : <LoginHistoryTab />}
    </div>
  );
}
