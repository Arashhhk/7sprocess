const TONE_STYLES = {
  neutral: "border-zinc-700 text-zinc-400",
  gold: "border-[#d4b38a]/40 text-[#d4b38a] bg-[#d4b38a]/10",
  success: "border-emerald-400/40 text-emerald-300 bg-emerald-400/10",
  warning: "border-amber-400/40 text-amber-300 bg-amber-400/10",
  danger: "border-red-400/40 text-red-300 bg-red-400/10",
  info: "border-sky-400/40 text-sky-300 bg-sky-400/10",
};

const STATUS_TONE = {
  pending: "warning",
  paid: "success",
  preparing: "info",
  out_for_delivery: "info",
  delivered: "success",
  cancelled: "danger",
  refunded: "neutral",
  failed: "danger",
  active: "success",
  closed: "neutral",
  suspended: "warning",
  banned: "danger",
  approved: "success",
  rejected: "danger",
  accepted: "success",
};

export default function Badge({ children, tone }) {
  const resolvedTone = tone || STATUS_TONE[children?.toString()?.toLowerCase()] || "neutral";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider font-sans border ${TONE_STYLES[resolvedTone]}`}
    >
      {typeof children === "string" ? children.replace(/_/g, " ") : children}
    </span>
  );
}
