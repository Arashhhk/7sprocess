"use client";

import { useToast } from "@/contexts/ToastContext";

const TONE_STYLES = {
  default: "border-[#d4b38a]/40",
  success: "border-emerald-400/50",
  error: "border-red-400/50",
  warning: "border-amber-400/50",
};

const TONE_DOT = {
  default: "bg-[#d4b38a]",
  success: "bg-emerald-400",
  error: "bg-red-400",
  warning: "bg-amber-400",
};

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (!toasts.length) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => dismiss(toast.id)}
          className={`toast-enter pointer-events-auto w-full max-w-sm rounded-2xl border bg-[#0c0c0c]/95 backdrop-blur-xl px-4 py-3 shadow-2xl cursor-pointer ${
            TONE_STYLES[toast.tone] || TONE_STYLES.default
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span
              className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${TONE_DOT[toast.tone] || TONE_DOT.default}`}
            />
            <div className="min-w-0">
              <p className="tit text-sm text-white leading-tight">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{toast.description}</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
