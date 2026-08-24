"use client";

import { useState } from "react";
import LayerList from "@/components/orderScreen/LayerList";

function fmtTime(d) {
  return new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

/**
 * One order on the live Order Screen queue. Two-step flow:
 *  1) "Order Ready" -- stays on the queue, now shown as ready for pickup,
 *     fires the customer's elevated alert.
 *  2) "Delivered" -- only shown once ready; removes it from the queue.
 */
export default function OrderCard({ order, onReady, onDelivered }) {
  const [busy, setBusy] = useState(false);
  const isReady = order.status === "ready";

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn(order._id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 ${
        isReady ? "border-emerald-400/40 bg-emerald-400/5" : "border-white/10 bg-zinc-900/60"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-white tit text-base">#{order.orderNumber}</p>
        <span className="text-zinc-500 text-xs">{fmtTime(order.createdAt)}</span>
      </div>
      <p className="text-zinc-400 text-xs mb-3">
        {order.user?.name} {order.user?.phone ? `· ${order.user.phone}` : ""}
      </p>

      <div className="space-y-2 mb-3">
        {order.items.map((item, i) => (
          <div key={i} className="border-t border-white/5 pt-2 first:border-t-0 first:pt-0">
            <p className="text-white text-sm">
              {item.quantity}x {item.name}
            </p>
            <LayerList layers={item.layers} />
          </div>
        ))}
      </div>

      {order.notes && <p className="text-zinc-500 text-xs italic mb-3">"{order.notes}"</p>}

      {isReady ? (
        <div className="flex items-center gap-2">
          <span className="text-emerald-300 text-xs tit uppercase tracking-wider flex-1">Ready — waiting for pickup</span>
          <button
            onClick={() => run(onDelivered)}
            disabled={busy}
            className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider disabled:opacity-60"
          >
            {busy ? "..." : "Delivered"}
          </button>
        </div>
      ) : (
        <button
          onClick={() => run(onReady)}
          disabled={busy}
          className="w-full py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider disabled:opacity-60"
        >
          {busy ? "..." : "Order Ready"}
        </button>
      )}
    </div>
  );
}
