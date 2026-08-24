"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/apiClient";
import { useToast } from "@/contexts/ToastContext";
import OrderStatusBadge from "@/components/orders/OrderStatusBadge";
import LayerList from "@/components/orderScreen/LayerList";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

const STATUS_STEPS = ["pending", "paid", "preparing", "ready", "out_for_delivery", "delivered"];

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const load = () => {
    setError(null);
    api
      .get(`/api/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message || "Failed to load order"));
  };

  useEffect(load, [id]);

  // Poll while the order is still active, so status updates (e.g. Ready)
  // show up without a manual refresh.
  useEffect(() => {
    if (!order || ["delivered", "cancelled"].includes(order.status)) return;
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, [order?.status, id]);

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await api.post(`/api/orders/${id}/cancel`);
      showToast({ title: "Order cancelled", tone: "success" });
      load();
    } catch (err) {
      showToast({ title: "Couldn't cancel order", description: err.message, tone: "error" });
    } finally {
      setIsCancelling(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] px-4 pt-6">
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] px-4 pt-6 space-y-3">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  const canCancel = ["pending", "paid"].includes(order.status);
  const stepIndex = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="min-h-screen bg-[#0c0c0c] pb-10">
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-400 hover:text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] font-sans">Order</p>
          <h1 className="tit text-white text-xl">#{order.orderNumber}</h1>
        </div>
      </header>

      <div className="px-4 space-y-4">
        {/* Status */}
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-zinc-500 text-xs font-sans">{fmtDate(order.createdAt)}</p>
            <OrderStatusBadge status={order.status} />
          </div>
          {order.status === "cancelled" ? (
            <p className="text-red-300 text-xs mt-2">This order was cancelled.</p>
          ) : (
            stepIndex >= 0 && (
              <div className="flex items-center gap-1 mt-3">
                {STATUS_STEPS.map((step, i) => (
                  <div
                    key={step}
                    className={`h-1 flex-1 rounded-full ${i <= stepIndex ? "bg-[#d4b38a]" : "bg-zinc-800"}`}
                  />
                ))}
              </div>
            )
          )}
        </div>

        {/* Items */}
        <div>
          <p className="text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans mb-2 px-1">Items</p>
          <div className="space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-zinc-900/50 px-4 py-3 flex items-start justify-between">
                <div>
                  <p className="text-white text-sm">{item.quantity}× {item.name}</p>
                  <LayerList layers={item.layers} dense />
                </div>
                <span className="text-zinc-300 text-sm">{money(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 space-y-1.5">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Subtotal</span>
            <span>{money(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-xs text-zinc-400">
              <span>Discount</span>
              <span>-{money(order.discountAmount)}</span>
            </div>
          )}
          {order.deliveryFee > 0 && (
            <div className="flex justify-between text-xs text-zinc-400">
              <span>Delivery</span>
              <span>{money(order.deliveryFee)}</span>
            </div>
          )}
          {order.taxAmount > 0 && (
            <div className="flex justify-between text-xs text-zinc-400">
              <span>Tax</span>
              <span>{money(order.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm text-[#d4b38a] tit pt-1.5 border-t border-white/10 mt-1.5">
            <span>Total</span>
            <span>{money(order.total)}</span>
          </div>
        </div>

        {order.notes && (
          <p className="text-zinc-500 text-xs italic px-1">"{order.notes}"</p>
        )}

        {canCancel && (
          <button
            onClick={handleCancel}
            disabled={isCancelling}
            className="w-full py-3 rounded-full border border-red-500/30 text-red-300 text-xs font-sans uppercase tracking-wider hover:bg-red-500/10 transition-colors disabled:opacity-60"
          >
            {isCancelling ? "Cancelling..." : "Cancel Order"}
          </button>
        )}
      </div>
    </div>
  );
}
