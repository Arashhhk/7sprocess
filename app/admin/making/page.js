"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { useToast } from "@/contexts/ToastContext";
import PageHeader from "@/components/admin/PageHeader";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { Field, TextInput, Checkbox } from "@/components/admin/FormField";
import UseIngredientsEditor, { toRows, toUseArray } from "@/components/admin/UseIngredientsEditor";

const EMPTY_DRAFT = { name: "", price: "", imageName: "", isAvailable: true, displayOrder: 0, useRows: [] };

/**
 * Admin > Making — fully independent from Menu/Products: its own items,
 * own prices, own images. Full create/edit/delete, since Making items are
 * managed entirely from here (unlike Menu, which is DB-seeded).
 */
export default function AdminMakingPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]); // for the ingredient picker only
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editingId, setEditingId] = useState(null); // "_new" while creating
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [isSaving, setIsSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    setError(null);
    Promise.all([
      api.get("/api/admin/making-items"),
      api.get("/api/admin/inventory-items"),
    ])
      .then(([itemsRes, invRes]) => {
        setItems(itemsRes.data);
        setInventoryItems(invRes.data);
      })
      .catch((err) => setError(err.message || "Failed to load Making items"))
      .finally(() => setIsLoading(false));
  };

  useEffect(load, []);

  const startCreate = () => {
    setEditingId("_new");
    setDraft(EMPTY_DRAFT);
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setDraft({
      name: item.name,
      price: item.price,
      imageName: item.imageName,
      isAvailable: item.isAvailable,
      displayOrder: item.displayOrder,
      useRows: toRows(item.use),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
  };

  const save = async () => {
    if (!draft.name.trim() || !draft.price || !draft.imageName.trim()) {
      showToast({ title: "Name, price, and image name are required", tone: "error" });
      return;
    }
    if (toUseArray(draft.useRows).length === 0) {
      showToast({ title: "Select at least one inventory item this layer uses", tone: "error" });
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        price: Number(draft.price),
        imageName: draft.imageName.trim(),
        isAvailable: draft.isAvailable,
        displayOrder: Number(draft.displayOrder) || 0,
        use: toUseArray(draft.useRows),
      };
      if (editingId === "_new") {
        await api.post("/api/admin/making-items", payload);
        showToast({ title: "Making item created", tone: "success" });
      } else {
        await api.patch(`/api/admin/making-items/${editingId}`, payload);
        showToast({ title: "Making item updated", tone: "success" });
      }
      cancelEdit();
      load();
    } catch (err) {
      showToast({ title: "Couldn't save", description: err.message, tone: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/api/admin/making-items/${deleting._id}`);
      showToast({ title: "Making item deleted", tone: "success" });
      setDeleting(null);
      load();
    } catch (err) {
      showToast({ title: "Couldn't delete", description: err.message, tone: "error" });
    }
  };

  if (error) {
    return (
      <div>
        <PageHeader title="Making" />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Making" />
        <div className="px-4 lg:px-8 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const renderForm = () => (
    <div className="rounded-2xl border border-[#d4b38a]/30 bg-zinc-900/60 p-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name">
          <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Extra shot" />
        </Field>
        <Field label="Price (Toman)">
          <TextInput type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="15000" />
        </Field>
      </div>
      <Field label="Image name" hint="Just the filename, no extension -- e.g. 'espresso' becomes /img/espresso.jpg. Upload the .jpg to /public/img yourself first.">
        <TextInput value={draft.imageName} onChange={(e) => setDraft({ ...draft, imageName: e.target.value })} placeholder="espresso" />
      </Field>
      <Field label="Display order" hint="Lower numbers show first in the layer picker">
        <TextInput type="number" value={draft.displayOrder} onChange={(e) => setDraft({ ...draft, displayOrder: e.target.value })} />
      </Field>
      <Checkbox label="Available as a layer option" checked={draft.isAvailable} onChange={(v) => setDraft({ ...draft, isAvailable: v })} />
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
        title="Making"
        subtitle={`${items.length} items — independent from the Menu, with their own prices and images`}
        actions={
          editingId === null && (
            <button
              onClick={startCreate}
              className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors"
            >
              New Item
            </button>
          )
        }
      />

      <div className="px-4 lg:px-8 space-y-3">
        {editingId === "_new" && renderForm()}

        {items.map((item) => {
          const isEditing = editingId === item._id;
          return (
            <div key={item._id} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4">
              {!isEditing ? (
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm truncate">{item.name}</p>
                    <p className="text-zinc-500 text-xs">
                      {Number(item.price).toLocaleString("en-US")} تومان
                      {!item.isAvailable && " · Hidden"}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(item)}
                    className="px-4 py-2 rounded-full border border-[#d4b38a]/50 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors flex-shrink-0"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleting(item)}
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

        {items.length === 0 && editingId !== "_new" && (
          <p className="text-zinc-500 text-sm text-center py-8">No Making items yet — click "New Item" to add one.</p>
        )}
      </div>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          description="Removes it from the layer picker. This cannot be undone."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
