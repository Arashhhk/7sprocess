"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCustomerProfile } from "@/hooks/useCustomerProfile";
import { useToast } from "@/contexts/ToastContext";
import PageHeader from "@/components/admin/PageHeader";
import Badge from "@/components/admin/Badge";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Drawer from "@/components/admin/Drawer";
import { Field, TextInput, TextArea, SubmitButton } from "@/components/admin/FormField";
import { Avatar } from "@/components/club/MemberAvatarStack";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import EmptyState from "@/components/common/EmptyState";

function fmtDate(d) {
  return d ? new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

function InfoCard({ label, value, tone }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
      <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-sans">{label}</p>
      <p className={`font-sans text-xl mt-1 ${tone === "gold" ? "text-[#d4b38a]" : "text-white"}`}>{value}</p>
    </div>
  );
}

function SuspendDrawer({ onClose, onSuspend }) {
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSuspend({ reason, until: until || undefined });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title="Suspend customer" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Reason">
          <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this account being suspended?" />
        </Field>
        <Field label="Suspended until (optional)" hint="Leave blank to suspend indefinitely until manually reactivated.">
          <TextInput type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
        </Field>
        <SubmitButton isSubmitting={isSubmitting}>Suspend account</SubmitButton>
      </form>
    </Drawer>
  );
}

function BanDrawer({ onClose, onBan }) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onBan(reason);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title="Ban customer" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Field label="Reason">
          <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this account being banned?" />
        </Field>
        <p className="text-xs text-red-400 mb-4">Banning is permanent until manually reversed. The customer will be logged out everywhere immediately.</p>
        <SubmitButton isSubmitting={isSubmitting}>Ban account</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function CustomerDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { profile, isLoading, error, refresh, setRole, suspend, ban, reactivate, remove } = useCustomerProfile(id);

  const [showSuspend, setShowSuspend] = useState(false);
  const [showBan, setShowBan] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (isLoading) {
    return (
      <div className="px-4 lg:px-8 pt-6 space-y-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }
  if (error || !profile) return <ErrorState message={error} onRetry={refresh} />;

  const { user, orders, totalSpent, paidOrderCount, favorites, clubStats, recentLogins } = profile;

  const handleAction = async (fn, successMsg) => {
    try {
      await fn();
      showToast({ title: successMsg, tone: "success" });
    } catch (err) {
      showToast({ title: "Action failed", description: err.message, tone: "error" });
    }
  };

  return (
    <div className="pb-12">
      <PageHeader
        title={user.name}
        subtitle={user.email}
        actions={
          <>
            <button
              onClick={() => router.back()}
              className="px-4 py-2 rounded-full border border-white/10 text-zinc-400 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors"
            >
              Back
            </button>
          </>
        }
      />

      <div className="px-4 lg:px-8 flex flex-wrap items-center gap-2 mb-5">
        <Badge tone={user.role === "admin" ? "gold" : "neutral"}>{user.role}</Badge>
        <Badge>{user.accountStatus}</Badge>
        {!user.isActive && <Badge tone="danger">deactivated</Badge>}
      </div>

      <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <InfoCard label="Total Spent" value={money(totalSpent)} tone="gold" />
        <InfoCard label="Paid Orders" value={paidOrderCount} />
        <InfoCard label="Registered" value={fmtDate(user.createdAt)} />
        <InfoCard label="Last Login" value={fmtDate(user.lastLoginAt)} />
      </div>

      {/* Actions */}
      <div className="px-4 lg:px-8 flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => handleAction(() => setRole(user.role === "admin" ? "user" : "admin"), "Role updated")}
          className="px-4 py-2 rounded-full border border-[#d4b38a]/40 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors"
        >
          Make {user.role === "admin" ? "Customer" : "Admin"}
        </button>
        {user.accountStatus !== "suspended" && (
          <button onClick={() => setShowSuspend(true)} className="px-4 py-2 rounded-full border border-amber-400/40 text-amber-300 text-xs font-sans uppercase tracking-wider hover:bg-amber-400/10 transition-colors">
            Suspend
          </button>
        )}
        {user.accountStatus !== "banned" && (
          <button onClick={() => setShowBan(true)} className="px-4 py-2 rounded-full border border-red-400/40 text-red-300 text-xs font-sans uppercase tracking-wider hover:bg-red-400/10 transition-colors">
            Ban
          </button>
        )}
        {user.accountStatus !== "active" && (
          <button onClick={() => handleAction(reactivate, "Account reactivated")} className="px-4 py-2 rounded-full border border-emerald-400/40 text-emerald-300 text-xs font-sans uppercase tracking-wider hover:bg-emerald-400/10 transition-colors">
            Reactivate
          </button>
        )}
        <button onClick={() => setShowDeleteConfirm(true)} className="px-4 py-2 rounded-full border border-zinc-700 text-zinc-500 text-xs font-sans uppercase tracking-wider hover:text-red-400 hover:border-red-400/40 transition-colors">
          Delete
        </button>
      </div>

      {/* Club stats */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Club Statistics</p>
      <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <InfoCard label="Club Access" value={clubStats.hasActiveAccess ? `Active (${clubStats.accessSource})` : "None"} />
        <InfoCard label="Requests Sent — Accepted" value={clubStats.requestsSent.accepted} />
        <InfoCard label="Requests Received — Accepted" value={clubStats.requestsReceived.accepted} />
        <InfoCard label="Requests Rejected (sent)" value={clubStats.requestsSent.rejected} />
      </div>

      {/* Order history */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Order History</p>
      <div className="px-4 lg:px-8 space-y-2 mb-6">
        {orders.items.length === 0 ? (
          <EmptyState title="No orders yet" />
        ) : (
          orders.items.map((o) => (
            <div key={o._id} className="rounded-xl border border-white/10 bg-zinc-900/50 px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-white text-sm">{o.orderNumber}</p>
                <p className="text-zinc-500 text-xs">{fmtDate(o.createdAt)}</p>
              </div>
              <div className="text-right flex items-center gap-3">
                <Badge>{o.status}</Badge>
                <span className="font-sans text-[#d4b38a] text-sm">{money(o.total)}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Favorites */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Favorite Products</p>
      <div className="px-4 lg:px-8 flex flex-wrap gap-2 mb-6">
        {favorites.length === 0 ? (
          <EmptyState title="No favorites yet" />
        ) : (
          favorites.map((f) => (
            <span key={f._id} className="px-3 py-1.5 rounded-full border border-white/10 bg-zinc-900/50 text-xs text-zinc-300">
              {f.product?.name}
            </span>
          ))
        )}
      </div>

      {/* Login history */}
      <p className="px-4 lg:px-8 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">Recent Logins</p>
      <div className="px-4 lg:px-8 space-y-1.5">
        {recentLogins.length === 0 ? (
          <EmptyState title="No login history yet" />
        ) : (
          recentLogins.map((l) => (
            <div key={l._id} className="rounded-xl border border-white/5 bg-zinc-900/30 px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400">{fmtDate(l.createdAt)}</span>
              <span className="text-zinc-500">{l.ip || "unknown IP"}</span>
              <Badge tone={l.success ? "success" : "danger"}>{l.success ? "success" : l.reason || "failed"}</Badge>
            </div>
          ))
        )}
      </div>

      {showSuspend && (
        <SuspendDrawer onClose={() => setShowSuspend(false)} onSuspend={(data) => handleAction(() => suspend(data), "Account suspended")} />
      )}
      {showBan && (
        <BanDrawer onClose={() => setShowBan(false)} onBan={(reason) => handleAction(() => ban(reason), "Account banned")} />
      )}
      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete this customer?"
          description="Their account will be anonymized and blocked from logging in. Order history is preserved."
          confirmLabel="Delete"
          onConfirm={() => handleAction(remove, "Customer deleted")}
          onClose={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
