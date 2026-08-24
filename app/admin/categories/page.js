"use client";

import { useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import Drawer from "@/components/admin/Drawer";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { Field, TextInput, TextArea, Checkbox, SubmitButton, FormError } from "@/components/admin/FormField";

function CategoryFormDrawer({ category, onClose, onSaved }) {
  const [title, setTitle] = useState(category?.title || "");
  const [description, setDescription] = useState(category?.description || "");
  const [order, setOrder] = useState(category?.order ?? 0);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [images, setImages] = useState(category?.image ? [category.image] : []);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const payload = { title, description, order: Number(order), isActive, image: images[0] || null };
      if (category) {
        await api.patch(`/api/admin/categories/${category._id}`, payload);
      } else {
        await api.post("/api/admin/categories", payload);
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
    <Drawer title={category ? "Edit Category" : "New Category"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Image">
          <ImageUploadField images={images} onChange={setImages} folder="categories" multiple={false} />
        </Field>
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} required />
        </Field>
        <Field label="Description">
          <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Display order">
          <TextInput type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
        </Field>
        <Field label=" ">
          <Checkbox label="Active (visible on storefront)" checked={isActive} onChange={setIsActive} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>{category ? "Save changes" : "Create category"}</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function AdminCategoriesPage() {
  const table = useAdminList("/api/admin/categories", { limit: 20, defaultSort: "order" });
  const { showToast } = useToast();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const handleSaved = () => {
    table.refresh();
    showToast({ title: editing ? "Category updated" : "Category created", tone: "success" });
    setEditing(null);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/categories/${deleting._id}`);
      table.refresh();
      showToast({ title: "Category deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete category", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "title",
      label: "Category",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.image} alt="" className="w-8 h-8 rounded-lg object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-zinc-800" />
          )}
          <span className="text-white text-sm">{row.title}</span>
        </div>
      ),
    },
    { key: "order", label: "Sort Order", render: (row) => row.order, mobile: true },
    { key: "isActive", label: "Status", render: (row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "hidden"}</Badge>, mobile: true },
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
        title="Categories"
        subtitle={`${table.meta.total} categories`}
        actions={
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors">
            New Category
          </button>
        }
      />
      <DataTable
        columns={columns}
        rows={table.items}
        isLoading={table.isLoading}
        error={table.error}
        onRetry={table.refresh}
        emptyTitle="No categories yet"
        renderMobileTitle={(row) => row.title}
        renderMobileMeta={(row) => <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "active" : "hidden"}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />

      {showForm && (
        <CategoryFormDrawer category={editing} onClose={() => setShowForm(false)} onSaved={handleSaved} />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.title}"?`}
          description="This can't be undone. Categories with existing products can't be deleted."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
