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
import ImageUploadField from "@/components/admin/ImageUploadField";
import { Field, TextInput, TextArea, Select, Checkbox, SubmitButton, FormError } from "@/components/admin/FormField";

function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

function useCategoryOptions() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get("/api/admin/categories?limit=100").then((res) => setCategories(res.data)).catch(() => {});
  }, []);
  return categories;
}

function ProductFormDrawer({ product, categories, onClose, onSaved }) {
  const [name, setName] = useState(product?.name || "");
  const [description, setDescription] = useState(product?.description || "");
  const [price, setPrice] = useState(product?.price ?? "");
  const [category, setCategory] = useState(product?.category?._id || product?.category || categories[0]?._id || "");
  const [stock, setStock] = useState(product?.stock ?? 0);
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);
  const [tags, setTags] = useState((product?.tags || []).join(", "));
  const [images, setImages] = useState(product?.images || []);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const payload = {
        name,
        description,
        price: Number(price),
        category,
        stock: Number(stock),
        isAvailable,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        images,
      };
      if (product) {
        await api.patch(`/api/admin/products/${product._id}`, payload);
      } else {
        await api.post("/api/admin/products", payload);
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
    <Drawer title={product ? "Edit Product" : "New Product"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Images">
          <ImageUploadField images={images} onChange={setImages} folder="products" />
        </Field>
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Description">
          <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price">
            <TextInput type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </Field>
          <Field label="Stock">
            <TextInput type="number" value={stock} onChange={(e) => setStock(e.target.value)} required />
          </Field>
        </div>
        <Field label="Category">
          <Select value={category} onChange={(e) => setCategory(e.target.value)} options={categories.map((c) => ({ value: c._id, label: c.title }))} />
        </Field>
        <Field label="Tags (comma-separated)">
          <TextInput value={tags} onChange={(e) => setTags(e.target.value)} placeholder="espresso, hot, bestseller" />
        </Field>
        <Field label=" ">
          <Checkbox label="Available on storefront" checked={isAvailable} onChange={setIsAvailable} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>{product ? "Save changes" : "Create product"}</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function AdminProductsPage() {
  const table = useAdminList("/api/admin/products", { limit: 20 });
  const categories = useCategoryOptions();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const handleSaved = () => {
    table.refresh();
    showToast({ title: editing ? "Product updated" : "Product created", tone: "success" });
    setEditing(null);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/products/${deleting._id}`);
      table.refresh();
      showToast({ title: "Product deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete product", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "name",
      label: "Product",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.images?.[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-zinc-800" />
          )}
          <div>
            <p className="text-white text-sm">{row.name}</p>
            <p className="text-zinc-500 text-xs">{row.category?.title}</p>
          </div>
        </div>
      ),
    },
    { key: "price", label: "Price", render: (row) => <span className="text-[#d4b38a] font-sans">{money(row.price)}</span>, mobile: true },
    { key: "stock", label: "Stock", render: (row) => <span className={row.stock === 0 ? "text-red-400" : row.stock <= 5 ? "text-amber-400" : "text-zinc-300"}>{row.stock}</span>, mobile: true },
    { key: "soldCount", label: "Sold", render: (row) => row.soldCount, mobile: true },
    { key: "isAvailable", label: "Status", render: (row) => <Badge tone={row.isAvailable ? "success" : "neutral"}>{row.isAvailable ? "available" : "hidden"}</Badge>, mobile: true },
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
        title="Products"
        subtitle={`${table.meta.total} products`}
        actions={
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors">
            New Product
          </button>
        }
      />
      <SearchFilterBar
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search products..."
        filterGroups={[
          {
            key: "category",
            value: table.filters.category || "",
            onChange: (v) => table.setFilter("category", v),
            options: [{ value: "", label: "All Categories" }, ...categories.map((c) => ({ value: c._id, label: c.title }))],
          },
          {
            key: "isAvailable",
            value: table.filters.isAvailable ?? "",
            onChange: (v) => table.setFilter("isAvailable", v),
            options: [
              { value: "", label: "All" },
              { value: "true", label: "Available" },
              { value: "false", label: "Hidden" },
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
        emptyTitle="No products found"
        renderMobileTitle={(row) => row.name}
        renderMobileSubtitle={(row) => row.category?.title}
        renderMobileMeta={(row) => <span className="text-[#d4b38a] font-sans text-sm">{money(row.price)}</span>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />

      {showForm && (
        <ProductFormDrawer product={editing} categories={categories} onClose={() => setShowForm(false)} onSaved={handleSaved} />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          description="This can't be undone."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
