"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/apiClient";
import { useToast } from "@/contexts/ToastContext";
import PageHeader from "@/components/admin/PageHeader";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

export default function CreateDemoOrderPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [userId, setUserId] = useState("");
  const [items, setItems] = useState([{ name: "", quantity: 1, unitPrice: 0 }]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateItem = (idx, key, val) => {
    const updated = [...items];
    updated[idx][key] = val;
    setItems(updated);
  };

  const addItem = () => {
    setItems([...items, { name: "", quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const validItems = items.filter((item) => item.name && item.quantity > 0 && item.unitPrice > 0);
      if (!validItems.length) {
        showToast({ title: "Add at least one valid item", tone: "error" });
        setIsSubmitting(false);
        return;
      }

      const res = await api.post("/api/admin/orders/demo", {
        userId,
        items: validItems,
        notes: notes || undefined,
      });

      showToast({ title: "Demo order created", tone: "success" });
      router.push(`/admin/orders/${res.data._id}`);
    } catch (err) {
      showToast({ title: "Couldn't create demo order", description: err.message, tone: "error" });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Demo Order" subtitle="For testing — no payment required, inventory auto-deducted if enabled" />

      <form onSubmit={handleSubmit} className="px-4 lg:px-8 space-y-4 max-w-3xl">
        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-sans">Customer User ID</label>
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
            placeholder="Paste a user ID here..."
            className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50"
          />
        </div>

        <div>
          <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-sans mb-2">Items</p>
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-end">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateItem(idx, "name", e.target.value)}
                  placeholder="Item name"
                  className="flex-1 bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))}
                  placeholder="Qty"
                  min="1"
                  className="w-16 bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
                <input
                  type="number"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(idx, "unitPrice", Number(e.target.value))}
                  placeholder="Price"
                  step="0.01"
                  min="0"
                  className="w-24 bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="px-3 py-2 text-xs text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addItem}
            className="mt-2 text-[10px] text-[#d4b38a] uppercase tracking-wider hover:text-[#d4b38a]/80 transition-colors"
          >
            + Add item
          </button>
        </div>

        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-sans">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            placeholder="Order notes..."
            className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 resize-none"
            rows="3"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !userId || !items.some((i) => i.name)}
          className="px-6 py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider disabled:opacity-60"
        >
          {isSubmitting ? "Creating..." : "Create Demo Order"}
        </button>
      </form>
    </div>
  );
}
