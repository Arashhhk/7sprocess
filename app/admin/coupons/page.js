"use client";

import { useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import Drawer from "@/components/admin/Drawer";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { Field, TextInput, Select, Checkbox, SubmitButton, FormError } from "@/components/admin/FormField";

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never";
}

function CouponFormDrawer({ coupon, onClose, onSaved }) {
  const [code, setCode] = useState(coupon?.code || "");
  const [type, setType] = useState(coupon?.type || "percentage");
  const [value, setValue] = useState(coupon?.value ?? "");
  const [minOrderAmount, setMinOrderAmount] = useState(coupon?.minOrderAmount ?? 0);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(coupon?.maxDiscountAmount ?? "");
  const [usageLimit, setUsageLimit] = useState(coupon?.usageLimit ?? "");
  const [perUserLimit, setPerUserLimit] = useState(coupon?.perUserLimit ?? 1);
  const [expiresAt, setExpiresAt] = useState(coupon?.expiresAt ? coupon.expiresAt.slice(0, 10) : "");
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const payload = {
        code,
        type,
        value: Number(value),
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscountAmount: maxDiscountAmount === "" ? null : Number(maxDiscountAmount),
        usageLimit: usageLimit === "" ? null : Number(usageLimit),
        perUserLimit: Number(perUserLimit) || 1,
        expiresAt: expiresAt || null,
        isActive,
      };
      if (coupon) {
        await api.patch(`/api/admin/coupons/${coupon._id}`, payload);
      } else {
        await api.post("/api/admin/coupons", payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title={coupon ? "Edit Coupon" : "New Coupon"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Code">
          <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required placeholder="SUMMER20" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)} options={[{ value: "percentage", label: "Percentage" }, { value: "fixed", label: "Fixed Amount" }]} />
          </Field>
          <Field label={type === "percentage" ? "Value (%)" : "Value ($)"}>
            <TextInput type="number" value={value} onChange={(e) => setValue(e.target.value)} required />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Min. order amount">
            <TextInput type="number" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} />
          </Field>
          <Field label="Max discount (optional)">
            <TextInput type="number" value={maxDiscountAmount} onChange={(e) => setMaxDiscountAmount(e.target.value)} placeholder="No cap" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Usage limit (optional)">
            <TextInput type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
          </Field>
          <Field label="Per-user limit">
            <TextInput type="number" value={perUserLimit} onChange={(e) => setPerUserLimit(e.target.value)} />
          </Field>
        </div>
        <Field label="Expiration date (optional)">
          <TextInput type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </Field>
        <Field label=" ">
          <Checkbox label="Active" checked={isActive} onChange={setIsActive} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>{coupon ? "Save changes" : "Create coupon"}</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function AdminCouponsPage() {
  const table = useAdminList("/api/admin/coupons", { limit: 20 });
  const { showToast } = useToast();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const handleSaved = () => {
    table.refresh();
    showToast({ title: editing ? "Coupon updated" : "Coupon created", tone: "success" });
    setEditing(null);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/coupons/${deleting._id}`);
      table.refresh();
      showToast({ title: "Coupon deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete coupon", description: err.message, tone: "error" });
    }
  };

  const columns = [
    { key: "code", label: "Code", render: (row) => <span className="text-white font-sans">{row.code}</span> },
    { key: "value", label: "Discount", render: (row) => (row.type === "percentage" ? `${row.value}%` : `$${row.value}`), mobile: true },
    { key: "usage", label: "Usage", render: (row) => `${row.usedCount}${row.usageLimit ? ` / ${row.usageLimit}` : ""}`, mobile: true },
    { key: "minOrder", label: "Min Order", render: (row) => (row.minOrderAmount ? `$${row.minOrderAmount}` : "—") },
    { key: "expiresAt", label: "Expires", render: (row) => fmtDate(row.expiresAt), mobile: true },
    { key: "isActive", label: "Status", render: (row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "inactive"}</Badge>, mobile: true },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <div className="flex items-center gap-3">
          <button onClick={(e) => { e.stopPropagation(); setEditing(row); setShowForm(true); }} className="text-xs text-zinc-400 hover:text-[#d4b38a] transition-colors">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeleting(row); }} className="text-xs text-zinc-500 hover:text-red-400 transition-colors">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Coupons"
        subtitle={`${table.meta.total} coupons`}
        actions={
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors">
            New Coupon
          </button>
        }
      />
      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "isActive",
            value: table.filters.isActive ?? "",
            onChange: (v) => table.setFilter("isActive", v),
            options: [
              { value: "", label: "All" },
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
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
        emptyTitle="No coupons yet"
        renderMobileTitle={(row) => row.code}
        renderMobileMeta={(row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "inactive"}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />

      {showForm && <CouponFormDrawer coupon={editing} onClose={() => setShowForm(false)} onSaved={handleSaved} />}
      {deleting && (
        <ConfirmDialog title={`Delete "${deleting.code}"?`} confirmLabel="Delete" onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
