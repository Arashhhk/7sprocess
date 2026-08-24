"use client";

import { useState } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import Badge from "@/components/admin/Badge";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Drawer from "@/components/admin/Drawer";
import { Field, TextArea, SubmitButton } from "@/components/admin/FormField";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function Stars({ rating }) {
  return (
    <span className="text-[#d4b38a] text-sm">
      {"★".repeat(rating)}
      <span className="text-zinc-700">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

function ReplyDrawer({ review, onClose, onSaved }) {
  const [reply, setReply] = useState(review.adminReply || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post(`/api/admin/reviews/${review._id}/reply`, { reply });
      onSaved();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer title="Reply to review" onClose={onClose}>
      <div className="mb-4 p-3 rounded-xl bg-zinc-900/50 border border-white/10">
        <Stars rating={review.rating} />
        <p className="text-zinc-300 text-sm mt-1.5">{review.comment}</p>
      </div>
      <form onSubmit={handleSubmit}>
        <Field label="Your reply">
          <TextArea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} required />
        </Field>
        <SubmitButton isSubmitting={isSubmitting}>Post reply</SubmitButton>
      </form>
    </Drawer>
  );
}

export default function AdminReviewsPage() {
  const table = useAdminList("/api/admin/reviews", { limit: 20 });
  const { showToast } = useToast();
  const [replying, setReplying] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const moderate = async (review, status) => {
    try {
      await api.patch(`/api/admin/reviews/${review._id}`, { status });
      table.refresh();
      showToast({ title: `Review ${status}`, tone: "success" });
    } catch (err) {
      showToast({ title: "Action failed", description: err.message, tone: "error" });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/reviews/${deleting._id}`);
      table.refresh();
      showToast({ title: "Review deleted", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't delete review", description: err.message, tone: "error" });
    }
  };

  return (
    <div>
      <PageHeader title="Reviews" subtitle={`${table.meta.total} reviews`} />
      <SearchFilterBar
        showSearch={false}
        filterGroups={[
          {
            key: "status",
            value: table.filters.status || "",
            onChange: (v) => table.setFilter("status", v),
            options: [
              { value: "", label: "All" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ],
          },
        ]}
      />

      <div className="px-4 lg:px-8 space-y-2.5">
        {table.isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
        ) : table.error ? (
          <ErrorState message={table.error} onRetry={table.refresh} />
        ) : table.items.length === 0 ? (
          <EmptyState title="No reviews found" />
        ) : (
          table.items.map((review) => (
            <div key={review._id} className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <p className="text-white text-sm">{review.user?.name}</p>
                  <p className="text-zinc-500 text-xs">on {review.product?.name}</p>
                </div>
                <Badge>{review.status}</Badge>
              </div>
              <Stars rating={review.rating} />
              {review.comment && <p className="text-zinc-300 text-sm mt-2">{review.comment}</p>}
              {review.adminReply && (
                <div className="mt-2 pl-3 border-l-2 border-[#d4b38a]/40">
                  <p className="text-[#d4b38a] text-xs">Your reply:</p>
                  <p className="text-zinc-400 text-sm">{review.adminReply}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-white/5">
                {review.status !== "approved" && (
                  <button onClick={() => moderate(review, "approved")} className="text-xs px-3 py-1.5 rounded-full border border-emerald-400/40 text-emerald-300 hover:bg-emerald-400/10 transition-colors">Approve</button>
                )}
                {review.status !== "rejected" && (
                  <button onClick={() => moderate(review, "rejected")} className="text-xs px-3 py-1.5 rounded-full border border-amber-400/40 text-amber-300 hover:bg-amber-400/10 transition-colors">Reject</button>
                )}
                <button onClick={() => setReplying(review)} className="text-xs px-3 py-1.5 rounded-full border border-[#d4b38a]/40 text-[#d4b38a] hover:bg-[#d4b38a]/10 transition-colors">Reply</button>
                <button onClick={() => setDeleting(review)} className="text-xs px-3 py-1.5 rounded-full border border-zinc-700 text-zinc-500 hover:text-red-400 hover:border-red-400/40 transition-colors">Delete</button>
              </div>
            </div>
          ))
        )}
      </div>

      {replying && <ReplyDrawer review={replying} onClose={() => setReplying(null)} onSaved={table.refresh} />}
      {deleting && (
        <ConfirmDialog title="Delete this review?" confirmLabel="Delete" onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
