"use client";

export default function Drawer({ title, onClose, children, widthClass = "max-w-md" }) {
  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/70" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${widthClass} h-full bg-[#0c0c0c] border-l border-white/10 shadow-2xl flex flex-col overflow-hidden animate-item`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 flex-shrink-0">
          <h2 className="font-sans text-white text-lg">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
