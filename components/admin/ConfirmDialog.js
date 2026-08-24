"use client";

import { useState } from "react";

export default function ConfirmDialog({ title, description, confirmLabel = "Confirm", danger = true, onConfirm, onClose }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-[#0c0c0c] rounded-2xl border border-white/10 shadow-2xl p-6"
      >
        <h3 className="font-sans text-white text-base mb-2">{title}</h3>
        {description && <p className="text-zinc-500 text-sm leading-relaxed mb-5">{description}</p>}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full border border-white/10 text-zinc-400 text-xs font-sans uppercase tracking-wider hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className={`flex-1 py-2.5 rounded-full text-xs font-sans uppercase tracking-wider transition-colors disabled:opacity-60 flex items-center justify-center gap-2 ${
              danger ? "bg-red-500/90 text-white hover:bg-red-500" : "bg-[#d4b38a] text-[#0c0c0c] hover:bg-[#c4a378]"
            }`}
          >
            {isSubmitting && <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent spin-slow" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
