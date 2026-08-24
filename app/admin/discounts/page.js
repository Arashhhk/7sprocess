"use client";

import { useEffect, useState } from "react";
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
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function DiscountFormDrawer({ discount, onClose, onSaved }) {
  const [title, setTitle] = useState(discount?.title || "");
  const [type, setType] = useState(discount?.type || "percentage");
  const [value, setValue] = useState(discount?.value ?? "");
  const [scope, setScope] = useState(discount?.scope || "product");
  const [productId, setProductId] = useState(discount?.product?._id || discount?.product || "");
  const [categoryId, setCategoryId] = useState(discount?.category?._id || discount?.category || "");
  const [startsAt, setStartsAt] = useState(discount?.startsAt ? discount.startsAt.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const [endsAt, setEndsAt] = useState(discount?.endsAt ? discount.endsAt.slice(0, 10) : "");
  const [isActive, setIsActive] = useState(discount?.isActive ?? true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get("/api/admin/products?limit=100").then((res) => setProducts(res.data)).catch(() => {});
    api.get("/api/admin/categories?limit=100").then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const payload = {
        title,
        type,
        value: Number(value),
        scope,
        product: scope === "product" ? productId : undefined,
        category: scope === "category" ? categoryId : undefined,
        startsAt,
        endsAt,
        isActive,
      };
      if (discount) {
        await api.patch(`/api/admin/discounts/${discount._id}`, payload);
      } else {
        await api.post("/api/admin/discounts", payload);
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
    <Drawer title={discount ? "Edit Discount" : "New Discount"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Weekend Special" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)} options={[{ value: "percentage", label: "Percentage" }, { value: "fixed", label: "Fixed Amount" }]} />
          </Field>
          <Field label={type === "percentage" ? "Value (%)" : "Value ($)"}>
            <TextInput type="number" value={value} onChange={(e) => setValue(e.target.value)} required />
          </Field>
        </div>
        <Field label="Applies to">
          <Select value={scope} onChange={(e) => setScope(e.target.value)} options={[{ value: "product", label: "Specific Product" }, { value: "category", label: "Entire Category" }]} />
        </Field>
        {scope === "product" ? (
          <Field label="Product">
            <Select value={productId} onChange={(e) => setProductId(e.target.value)} options={[{ value: "", label: "Select..." }, ...products.map((p) => ({ value: p._id, label: p.name }))]} />
          </Field>
        ) : (
          <Field label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} options={[{ value: "", label: "Select..." }, ...categories.map((c) => ({ value: c._id, label: c.title }))]} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">
            <TextInput type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
          </Field>
          <Field label="Ends">
            <TextInput type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
          </Field>
        </div>
        <Field label=" ">
          <Checkbox label="Active" checked={isActive} onChange={setIsActive} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>{discount ? "Save changes" : "Create discount"}</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function AdminDiscountsPage() {
  const table = useAdminList("/api/admin/discounts", { limit: 20 });
  const { showToast } = useToast();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const handleSaved = () => {
    table.refresh();
    showToast({ title: editing ? "Discount updated" : "Discount created", tone: "success" });
    setEditing(null);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/discounts/${deleting._id}`);
      table.refresh();
      showToast({ title: "Discount deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete discount", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "title",
      label: "Discount",
      render: (row) => (
        <div>
          <p className="text-white text-sm">{row.title}</p>
          <p className="text-zinc-500 text-xs">{row.scope === "product" ? row.product?.name : row.category?.title}</p>
        </div>
      ),
    },
    { key: "value", label: "Value", render: (row) => (row.type === "percentage" ? `${row.value}%` : `$${row.value}`), mobile: true },
    { key: "window", label: "Window", render: (row) => `${fmtDate(row.startsAt)} – ${fmtDate(row.endsAt)}`, mobile: true },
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
        title="Discounts"
        subtitle={`${table.meta.total} discounts`}
        actions={
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors">
            New Discount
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
        emptyTitle="No discounts yet"
        renderMobileTitle={(row) => row.title}
        renderMobileMeta={(row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "inactive"}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />

      {showForm && <DiscountFormDrawer discount={editing} onClose={() => setShowForm(false)} onSaved={handleSaved} />}
      {deleting && (
        <ConfirmDialog title={`Delete "${deleting.title}"?`} confirmLabel="Delete" onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
