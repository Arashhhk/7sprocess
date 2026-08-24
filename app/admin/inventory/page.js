"use client";

import { useState, useEffect } from "react";
import { useInventorySummary, useProductOptions } from "@/hooks/useInventorySummary";
import { useAdminList } from "@/hooks/useAdminList";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import DataTable from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import Badge from "@/components/admin/Badge";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import Drawer from "@/components/admin/Drawer";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { Field, Select, TextInput, TextArea, SubmitButton, FormError } from "@/components/admin/FormField";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

const TYPE_TONE = { restock: "success", sale: "gold", damaged: "danger", wasted: "warning", adjustment: "info" };

const ACTION_TITLES = {
  restock: "Restock",
  damaged: "Report Damaged Stock",
  wasted: "Report Wasted Stock",
  adjustment: "Manual Stock Adjustment",
};

/** Creates a brand-new raw ingredient (InventoryItem) -- name + starting quantity. */
function NewIngredientDrawer({ onClose, onSaved }) {
  const [name, setName] = useState("");
  const [initialStock, setInitialStock] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Name is required");
    setError("");
    setIsSubmitting(true);
    try {
      await api.post("/api/admin/inventory-items", { name: name.trim(), initialStock: Number(initialStock) });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title="New Ingredient" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Name" hint="e.g. 'Milk', 'Espresso beans' -- consumed via a Menu/Making item's use mapping">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Milk" />
        </Field>
        <Field label="Starting quantity">
          <TextInput type="number" min="0" value={initialStock} onChange={(e) => setInitialStock(e.target.value)} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>Create</SubmitButton>
      </form>
    </Drawer>
  );
}

/** Restock/Damaged/Wasted/Adjustment for an ingredient (InventoryItem). */
function IngredientActionDrawer({ mode, items, onClose, onSaved }) {
  const [inventoryItemId, setInventoryItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inventoryItemId) return setError("Select an ingredient");
    setError("");
    setIsSubmitting(true);
    try {
      await api.post(`/api/admin/inventory-items/${inventoryItemId}/${mode}`, { quantity: Number(quantity), note });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title={`${ACTION_TITLES[mode]} — Ingredient`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Ingredient">
          <Select
            value={inventoryItemId}
            onChange={(e) => setInventoryItemId(e.target.value)}
            options={[{ value: "", label: "Select an ingredient..." }, ...items.map((i) => ({ value: i._id, label: `${i.name} (stock: ${i.stock})` }))]}
          />
        </Field>
        <Field label={mode === "adjustment" ? "Quantity change (+/-)" : "Quantity"}>
          <TextInput type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        <Field label="Note (optional)">
          <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>Save</SubmitButton>
      </form>
    </Drawer>
  );
}

/** Restock/Damaged/Wasted/Adjustment for a finished, sellable Menu product's own stock count. */
function ProductActionDrawer({ mode, onClose, onSaved }) {
  const products = useProductOptions();
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const endpoints = {
    restock: "/api/admin/inventory/restock",
    damaged: "/api/admin/inventory/damaged",
    wasted: "/api/admin/inventory/wasted",
    adjustment: "/api/admin/inventory/adjustment",
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId) return setError("Select a product");
    setError("");
    setIsSubmitting(true);
    try {
      const payload = { productId, quantity: Number(quantity), note };
      if (mode === "restock") payload.unitCost = Number(unitCost);
      await api.post(endpoints[mode], payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title={`${ACTION_TITLES[mode]} — Menu Item`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Menu product">
          <Select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            options={[{ value: "", label: "Select a product..." }, ...products.map((p) => ({ value: p._id, label: `${p.name} (stock: ${p.stock})` }))]}
          />
        </Field>
        <Field label={mode === "adjustment" ? "Quantity change (+/-)" : "Quantity"}>
          <TextInput type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        {mode === "restock" && (
          <Field label="Unit cost (optional)">
            <TextInput type="number" step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
          </Field>
        )}
        <Field label="Note (optional)">
          <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError>{error}</FormError>
        <SubmitButton isSubmitting={isSubmitting}>Save</SubmitButton>
      </form>
    </Drawer>
  );
}

function ActionButtons({ onNew, onAction, showNew }) {
  return (
    <>
      {showNew && (
        <button onClick={onNew} className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors">
          New Ingredient
        </button>
      )}
      <button onClick={() => onAction("restock")} className="px-4 py-2 rounded-full border border-white/10 text-zinc-300 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors">
        Restock
      </button>
      <button onClick={() => onAction("damaged")} className="px-4 py-2 rounded-full border border-red-400/40 text-red-300 text-xs font-sans uppercase tracking-wider hover:bg-red-400/10 transition-colors">
        Damaged
      </button>
      <button onClick={() => onAction("wasted")} className="px-4 py-2 rounded-full border border-amber-400/40 text-amber-300 text-xs font-sans uppercase tracking-wider hover:bg-amber-400/10 transition-colors">
        Wasted
      </button>
      <button onClick={() => onAction("adjustment")} className="px-4 py-2 rounded-full border border-white/10 text-zinc-300 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors">
        Adjust
      </button>
    </>
  );
}

export default function InventoryPage() {
  const { summary, isLoading: summaryLoading, error: summaryError, refresh: refreshSummary } = useInventorySummary();
  const table = useAdminList("/api/admin/inventory", { limit: 20, defaultSort: "-createdAt" });
  const { showToast } = useToast();

  // Ingredient (InventoryItem) drawer state
  const [ingredientDrawer, setIngredientDrawer] = useState(null); // "new" | "restock" | "damaged" | "wasted" | "adjustment"
  // Menu item (Product finished-goods) drawer state
  const [productDrawer, setProductDrawer] = useState(null);

  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [deletingItem, setDeletingItem] = useState(null);

  const loadItems = () => {
    api
      .get("/api/admin/inventory-items")
      .then((res) => setItems(res.data))
      .catch(() => {})
      .finally(() => setItemsLoading(false));
  };

  useEffect(loadItems, []);

  const handleSaved = () => {
    refreshSummary();
    table.refresh();
    loadItems();
    showToast({ title: "Inventory updated", tone: "success" });
  };

  const confirmDeleteItem = async () => {
    try {
      await api.delete(`/api/admin/inventory-items/${deletingItem._id}`);
      showToast({ title: "Ingredient deleted", tone: "success" });
      setDeletingItem(null);
      handleSaved();
    } catch (err) {
      showToast({ title: "Couldn't delete item", description: err.message, tone: "error" });
    }
  };

  const columns = [
    {
      key: "item",
      label: "Item",
      render: (row) => (
        <span className="text-white text-sm">
          {row.product?.name || row.inventoryItem?.name || "—"}
          {row.inventoryItem && <span className="text-zinc-500 text-[10px] ml-1.5 uppercase tracking-wider">ingredient</span>}
        </span>
      ),
    },
    { key: "type", label: "Type", render: (row) => <Badge tone={TYPE_TONE[row.type]}>{row.type}</Badge>, mobile: true },
    { key: "quantity", label: "Qty", render: (row) => <span className={row.quantity < 0 ? "text-red-400" : "text-emerald-400"}>{row.quantity > 0 ? "+" : ""}{row.quantity}</span>, mobile: true },
    { key: "stockAfter", label: "Stock After", render: (row) => row.stockAfter, mobile: true },
    { key: "performedBy", label: "By", render: (row) => row.performedBy?.name || "System", mobile: true },
    { key: "createdAt", label: "Date", render: (row) => fmtDate(row.createdAt) },
  ];

  return (
    <div className="pb-12">
      <PageHeader
        title="Inventory"
        subtitle="Real stock ledger — ingredients consumed via `use`, and Menu item stock sold directly"
      />

      {summaryLoading ? (
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : summaryError ? (
        <ErrorState message={summaryError} onRetry={refreshSummary} />
      ) : (
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="Inventory Value" value={summary.totalInventoryValue} format="currency" icon="box" />
          <StatCard label="Restocked (units)" value={summary.restocked} icon="box" tone="success" />
          <StatCard label="Sold (units)" value={summary.sold} icon="bag" />
          <StatCard label="Damaged + Wasted" value={summary.damaged + summary.wasted} icon="box" tone="danger" />
          <StatCard label="Low Stock" value={summary.lowStockCount} icon="box" tone="warning" />
          <StatCard label="Out of Stock" value={summary.outOfStockCount} icon="box" tone="danger" />
        </div>
      )}

      {summary?.lowStockProducts?.length > 0 && (
        <div className="px-4 lg:px-8 mb-6 flex flex-wrap gap-2">
          {summary.lowStockProducts.map((p) => (
            <span key={p._id} className="px-3 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 text-amber-300 text-xs">
              {p.name} — {p.stock} left
            </span>
          ))}
        </div>
      )}

      {/* ---- Ingredients (InventoryItem) -- what a Menu/Making item's `use` mapping consumes ---- */}
      <div className="px-4 lg:px-8 flex items-center justify-between mb-2">
        <p className="text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Ingredients</p>
      </div>
      <div className="px-4 lg:px-8 flex flex-wrap gap-2 mb-3">
        <ActionButtons onNew={() => setIngredientDrawer("new")} onAction={setIngredientDrawer} showNew />
      </div>
      <div className="px-4 lg:px-8 space-y-2 mb-8">
        {itemsLoading ? (
          <Skeleton className="h-14 rounded-xl" />
        ) : items.length === 0 ? (
          <p className="text-zinc-500 text-sm py-4">No ingredients yet — click "New Ingredient" to add one.</p>
        ) : (
          items.map((item) => (
            <div key={item._id} className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/60 px-4 py-3">
              <div className="min-w-0">
                <p className="text-white text-sm truncate">{item.name}</p>
                <p className="text-zinc-500 text-xs">Stock: {item.stock}</p>
              </div>
              <button
                onClick={() => setDeletingItem(item)}
                className="px-3 py-1.5 rounded-full text-zinc-500 text-xs font-sans uppercase tracking-wider hover:text-red-400 transition-colors flex-shrink-0"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      {/* ---- Menu Item Stock (Product) -- finished, sellable items sold directly ---- */}
      <div className="px-4 lg:px-8 flex items-center justify-between mb-2">
        <p className="text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Menu Item Stock</p>
      </div>
      <div className="px-4 lg:px-8 flex flex-wrap gap-2 mb-8">
        <ActionButtons onAction={setProductDrawer} showNew={false} />
      </div>

      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Transaction History</p>
      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "type",
            value: table.filters.type || "",
            onChange: (v) => table.setFilter("type", v),
            options: [
              { value: "", label: "All Types" },
              { value: "restock", label: "Restock" },
              { value: "sale", label: "Sale" },
              { value: "damaged", label: "Damaged" },
              { value: "wasted", label: "Wasted" },
              { value: "adjustment", label: "Adjustment" },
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
        emptyTitle="No inventory transactions yet"
        renderMobileTitle={(row) => row.product?.name || row.inventoryItem?.name || "—"}
        renderMobileSubtitle={(row) => fmtDate(row.createdAt)}
        renderMobileMeta={(row) => <Badge tone={TYPE_TONE[row.type]}>{row.type}</Badge>}
      />
      <Pagination page={table.page} totalPages={table.meta.totalPages} onChange={table.setPage} total={table.meta.total} />

      {ingredientDrawer === "new" && <NewIngredientDrawer onClose={() => setIngredientDrawer(null)} onSaved={handleSaved} />}
      {ingredientDrawer && ingredientDrawer !== "new" && (
        <IngredientActionDrawer mode={ingredientDrawer} items={items} onClose={() => setIngredientDrawer(null)} onSaved={handleSaved} />
      )}
      {productDrawer && (
        <ProductActionDrawer mode={productDrawer} onClose={() => setProductDrawer(null)} onSaved={handleSaved} />
      )}
      {deletingItem && (
        <ConfirmDialog
          title={`Delete "${deletingItem.name}"?`}
          description="This removes it from Inventory permanently, including its transaction history. If any Menu or Making item still lists this as an ingredient, that ingredient will simply be skipped at checkout (not an error) -- update those items afterward if needed."
          confirmLabel="Delete"
          onConfirm={confirmDeleteItem}
          onClose={() => setDeletingItem(null)}
        />
      )}
    </div>
  );
}
