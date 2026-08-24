const STATUS_STYLES = {
  pending: { label: "Pending", cls: "border-zinc-600 bg-zinc-800/60 text-zinc-300" },
  paid: { label: "Paid", cls: "border-blue-500/40 bg-blue-500/10 text-blue-300" },
  preparing: { label: "Preparing", cls: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  ready: { label: "Ready", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  out_for_delivery: { label: "Out for Delivery", cls: "border-sky-500/40 bg-sky-500/10 text-sky-300" },
  delivered: { label: "Delivered", cls: "border-[#d4b38a]/40 bg-[#d4b38a]/10 text-[#d4b38a]" },
  cancelled: { label: "Cancelled", cls: "border-red-500/40 bg-red-500/10 text-red-300" },
};

export default function OrderStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-sans uppercase tracking-wider ${style.cls}`}>
      {style.label}
    </span>
  );
}
