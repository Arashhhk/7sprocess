"use client";

/**
 * Tier 2 fallback for the "Order Ready" alert (see useNotificationsFeed):
 * shown only when native browser notifications aren't available/granted.
 * A real blocking modal -- no dismiss-by-clicking-outside, no auto-hide --
 * since this is the customer's only chance to find out their order is
 * ready if we can't reach them via a native notification.
 */
export default function OrderReadyAlert({ notification, onDismiss }) {
  if (!notification) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-sm px-6">
      <div className="w-full max-w-sm rounded-3xl border border-[#d4b38a]/40 bg-zinc-900 p-6 text-center animate-item">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#d4b38a]/10 border border-[#d4b38a]/40 flex items-center justify-center text-[#d4b38a] mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="tit text-white text-lg mb-1">{notification.title}</p>
        <p className="text-zinc-400 text-sm mb-6">{notification.message}</p>
        <button
          onClick={onDismiss}
          className="w-full py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider active:scale-95 transition-transform"
        >
          OK
        </button>
      </div>
    </div>
  );
}
