"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { useToast } from "@/contexts/ToastContext";
import PageHeader from "@/components/admin/PageHeader";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { Field, TextInput, TextArea, Select, Checkbox } from "@/components/admin/FormField";
import UseIngredientsEditor, { toRows, toUseArray } from "@/components/admin/UseIngredientsEditor";

const EMPTY_DRAFT = { name: "", price: "", description: "", category: "", imageName: "", isAvailable: true, useRows: [] };

/**
 * Admin > Menu — full CRUD on Menu products: create, edit, delete.
 * Image is entered as just a filename (same convention everywhere in the
 * app: every image lives at /public/img/<name>.jpg) so the admin never
 * has to type a full path.
 */
export default function AdminMenuPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editingId, setEditingId] = useState(null); // "_new" while creating
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [isSaving, setIsSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    setError(null);
    Promise.all([
      api.get("/api/admin/categories?limit=100"),
      api.get("/api/admin/products?limit=100"),
      api.get("/api/admin/inventory-items"),
    ])
      .then(([catRes, prodRes, itemsRes]) => {
        setCategories(catRes.data);
        setProducts(prodRes.data);
        setInventoryItems(itemsRes.data);
      })
      .catch((err) => setError(err.message || "Failed to load menu"))
      .finally(() => setIsLoading(false));
  };

  useEffect(load, []);

  const startCreate = () => {
    setEditingId("_new");
    setDraft({ ...EMPTY_DRAFT, category: categories[0]?._id || "" });
  };

  const startEdit = (product) => {
    setEditingId(product._id);
    const currentImage = product.images?.[0] || "";
    // Existing products may have a full path stored (/img/name.jpg) --
    // pull just the filename back out for editing.
    const imageName = currentImage.replace(/^\/img\//, "").replace(/\.jpg$/, "");
    setDraft({
      name: product.name,
      price: product.price,
      description: product.description || "",
      category: product.category?._id || product.category || "",
      imageName,
      isAvailable: product.isAvailable,
      useRows: toRows(product.use),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
  };

  const save = async () => {
    if (!draft.name.trim() || !draft.price || !draft.category || !draft.imageName.trim()) {
      showToast({ title: "Name, price, category, and image name are all required", tone: "error" });
      return;
    }
    if (toUseArray(draft.useRows).length === 0) {
      showToast({ title: "Select at least one inventory item this product uses", tone: "error" });
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        price: Number(draft.price),
        description: draft.description,
        category: draft.category,
        images: [`/img/${draft.imageName.trim()}.jpg`],
        isAvailable: draft.isAvailable,
        use: toUseArray(draft.useRows),
      };
      if (editingId === "_new") {
        await api.post("/api/admin/products", payload);
        showToast({ title: "Product created", tone: "success" });
      } else {
        await api.patch(`/api/admin/products/${editingId}`, payload);
        showToast({ title: "Product updated", tone: "success" });
      }
      cancelEdit();
      load();
    } catch (err) {
      showToast({ title: "Couldn't save product", description: err.message, tone: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/api/admin/products/${deleting._id}`);
      showToast({ title: "Product deleted", tone: "success" });
      setDeleting(null);
      load();
    } catch (err) {
      showToast({ title: "Couldn't delete product", description: err.message, tone: "error" });
    }
  };

  if (error) {
    return (
      <div>
        <PageHeader title="Menu" />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Menu" />
        <div className="px-4 lg:px-8 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const categoryOptions = categories.map((c) => ({ value: c._id, label: c.title }));

  const renderForm = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name">
          <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Latte" />
        </Field>
        <Field label="Price (Toman)">
          <TextInput type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="45000" />
        </Field>
      </div>
      <Field label="Category">
        <Select
          value={draft.category}
          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
          options={[{ value: "", label: "Select category" }, ...categoryOptions]}
        />
      </Field>
      <Field label="Description">
        <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={2} />
      </Field>
      <Field label="Image name" hint="Just the filename, no extension -- e.g. 'latte' becomes /img/latte.jpg. Upload the .jpg to /public/img yourself first.">
        <TextInput value={draft.imageName} onChange={(e) => setDraft({ ...draft, imageName: e.target.value })} placeholder="latte" />
      </Field>
      <Checkbox label="Visible on menu" checked={draft.isAvailable} onChange={(v) => setDraft({ ...draft, isAvailable: v })} />
      <UseIngredientsEditor
        rows={draft.useRows}
        onChange={(rows) => setDraft({ ...draft, useRows: rows })}
        ingredientOptions={inventoryItems.map((item) => ({ value: item.name, label: item.name }))}
      />
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={save}
          disabled={isSaving}
          className="px-5 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button onClick={cancelEdit} disabled={isSaving} className="px-5 py-2 rounded-full border border-white/10 text-zinc-400 text-xs font-sans uppercase tracking-wider">
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <div className="pb-12">
      <PageHeader
        title="Menu"
        subtitle={`${products.length} products`}
        actions={
          editingId === null &&
          (categories.length === 0 ? (
            <span className="text-zinc-500 text-xs">Add a category first</span>
          ) : (
            <button
              onClick={startCreate}
              className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors"
            >
              New Product
            </button>
          ))
        }
      />

      <div className="px-4 lg:px-8 space-y-3">
        {editingId === "_new" && (
          <div className="rounded-2xl border border-[#d4b38a]/30 bg-zinc-900/60 p-4">{renderForm()}</div>
        )}

        {products.map((product) => {
          const isEditing = editingId === product._id;
          return (
            <div key={product._id} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4">
              {!isEditing ? (
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0">
                    {product.images?.[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm truncate">{product.name}</p>
                    <p className="text-zinc-500 text-xs">
                      {Number(product.price).toLocaleString("en-US")} تومان ·{" "}
                      {categories.find((c) => c._id === (product.category?._id || product.category))?.title || "—"}
                      {!product.isAvailable && " · Hidden"}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(product)}
                    className="px-4 py-2 rounded-full border border-[#d4b38a]/50 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors flex-shrink-0"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleting(product)}
                    className="px-3 py-2 rounded-full text-zinc-500 text-xs font-sans uppercase tracking-wider hover:text-red-400 transition-colors flex-shrink-0"
                  >
                    Delete
                  </button>
                </div>
              ) : (
                renderForm()
              )}
            </div>
          );
        })}

        {products.length === 0 && editingId !== "_new" && (
          <p className="text-zinc-500 text-sm text-center py-8">No products yet — click "New Product" to add one.</p>
        )}
      </div>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          description="Removes it from the Menu. This cannot be undone."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
