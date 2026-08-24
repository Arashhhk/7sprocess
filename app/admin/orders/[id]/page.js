"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAdminOrder } from "@/hooks/useAdminOrder";
import { useToast } from "@/contexts/ToastContext";
import PageHeader from "@/components/admin/PageHeader";
import Badge from "@/components/admin/Badge";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import LayerList from "@/components/orderScreen/LayerList";

function fmtDate(d) {
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

const NEXT_STATUS = {
  pending: { next: "paid", label: "Confirm Payment" },
  paid: { next: "preparing", label: "Start Preparing" },
  preparing: { next: "ready", label: "Mark Ready" },
  ready: { next: "out_for_delivery", label: "Mark Out for Delivery" },
  out_for_delivery: { next: "delivered", label: "Mark Delivered" },
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { order, isLoading, error, refresh, updateStatus, markPaid, refund, restore } = useAdminOrder(id);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRefundConfirm, setShowRefundConfirm] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return (
      <div className="px-4 lg:px-8 pt-6 space-y-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (error || !order) return <ErrorState message={error} onRetry={refresh} />;

  const run = async (fn, msg) => {
    setBusy(true);
    try {
      await fn();
      showToast({ title: msg, tone: "success" });
    } catch (err) {
      showToast({ title: "Action failed", description: err.message, tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const nextStep = NEXT_STATUS[order.status];
  const canCancel = ["pending", "paid", "preparing"].includes(order.status);
  const canRefund = order.paymentStatus === "paid";

  return (
    <div className="pb-12">
      <PageHeader
        title={order.orderNumber}
        subtitle={fmtDate(order.createdAt)}
        actions={
          <button onClick={() => router.back()} className="px-4 py-2 rounded-full border border-white/10 text-zinc-400 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors">
            Back
          </button>
        }
      />

      <div className="px-4 lg:px-8 flex flex-wrap items-center gap-2 mb-6">
        <Badge>{order.status}</Badge>
        <Badge>{order.paymentStatus}</Badge>
        <Badge tone="neutral">{order.paymentProvider}</Badge>
      </div>

      {/* Actions */}
      <div className="px-4 lg:px-8 flex flex-wrap gap-2 mb-6">
        {nextStep && (
          <button
            disabled={busy}
            onClick={() => run(() => updateStatus(nextStep.next), `Order marked ${nextStep.next}`)}
            className="px-4 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider hover:bg-[#c4a378] transition-colors disabled:opacity-60"
          >
            {nextStep.label}
          </button>
        )}
        {order.paymentStatus === "pending" && (
          <button
            disabled={busy}
            onClick={() => run(markPaid, "Marked as paid")}
            className="px-4 py-2 rounded-full border border-emerald-400/40 text-emerald-300 text-xs font-sans uppercase tracking-wider hover:bg-emerald-400/10 transition-colors"
          >
            Mark Paid
          </button>
        )}
        {order.status === "delivered" && (
          <button
            onClick={() => setShowRestoreConfirm(true)}
            className="px-4 py-2 rounded-full border border-[#d4b38a]/50 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors"
          >
            Undo Delivered
          </button>
        )}
        {canCancel && (
          <button onClick={() => setShowCancelConfirm(true)} className="px-4 py-2 rounded-full border border-red-400/40 text-red-300 text-xs font-sans uppercase tracking-wider hover:bg-red-400/10 transition-colors">
            Cancel Order
          </button>
        )}
        {canRefund && (
          <button onClick={() => setShowRefundConfirm(true)} className="px-4 py-2 rounded-full border border-zinc-600 text-zinc-400 text-xs font-sans uppercase tracking-wider hover:text-red-400 hover:border-red-400/40 transition-colors">
            Refund
          </button>
        )}
      </div>

      {/* Items */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Items</p>
      <div className="px-4 lg:px-8 space-y-2 mb-6">
        {order.items.map((item, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-zinc-900/50 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-white text-sm">{item.quantity}× {item.name}</p>
              <LayerList layers={item.layers} dense />
            </div>
            <span className="text-zinc-300 text-sm">{money(item.lineTotal)}</span>
          </div>
        ))}
      </div>

      {/* Pricing breakdown */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Payment Summary</p>
      <div className="px-4 lg:px-8 rounded-2xl border border-white/10 bg-zinc-900/50 p-4 mb-6 space-y-1.5 text-sm max-w-md">
        <div className="flex justify-between text-zinc-400"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-emerald-400">
            <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span><span>-{money(order.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between text-zinc-400"><span>Delivery Fee</span><span>{money(order.deliveryFee)}</span></div>
        <div className="flex justify-between text-zinc-400"><span>Tax</span><span>{money(order.taxAmount)}</span></div>
        <div className="flex justify-between text-white font-sans pt-1.5 border-t border-white/10"><span>Total</span><span className="text-[#d4b38a]">{money(order.total)}</span></div>
        {order.paymentReference && <p className="text-zinc-600 text-[11px] pt-2">Ref: {order.paymentReference}</p>}
      </div>

      {/* Shipping */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Delivery Address</p>
      <div className="px-4 lg:px-8 rounded-2xl border border-white/10 bg-zinc-900/50 p-4 mb-6 max-w-md text-sm text-zinc-300">
        <p>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}</p>
        <p>{order.shippingAddress.city} {order.shippingAddress.postalCode}</p>
        {order.shippingAddress.phone && <p className="text-zinc-500 mt-1">{order.shippingAddress.phone}</p>}
      </div>

      {/* Status history */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Status History</p>
      <div className="px-4 lg:px-8 space-y-1.5">
        {order.statusHistory.map((h, i) => (
          <div key={i} className="flex items-center justify-between text-xs rounded-lg border border-white/5 bg-zinc-900/30 px-4 py-2.5">
            <Badge>{h.status}</Badge>
            <span className="text-zinc-500">{fmtDate(h.at)}</span>
          </div>
        ))}
      </div>

      {showCancelConfirm && (
        <ConfirmDialog
          title="Cancel this order?"
          description="Any real products will be restocked automatically."
          confirmLabel="Cancel Order"
          onConfirm={() => run(() => updateStatus("cancelled", "Cancelled by admin"), "Order cancelled")}
          onClose={() => setShowCancelConfirm(false)}
        />
      )}
      {showRefundConfirm && (
        <ConfirmDialog
          title="Refund this order?"
          description="This restocks the items and marks the payment as refunded. This cannot be undone."
          confirmLabel="Refund"
          onConfirm={() => run(() => refund("Refunded by admin"), "Order refunded")}
          onClose={() => setShowRefundConfirm(false)}
        />
      )}
      {showRestoreConfirm && (
        <ConfirmDialog
          title="Undo Delivered?"
          description="Puts this order back into the active order queue as Ready. Nothing is deleted -- the full history (including having been marked Delivered) is preserved."
          confirmLabel="Restore Order"
          onConfirm={() => run(restore, "Order restored to the active queue")}
          onClose={() => setShowRestoreConfirm(false)}
        />
      )}
    </div>
  );
}
