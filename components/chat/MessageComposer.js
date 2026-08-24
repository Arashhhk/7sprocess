"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/apiClient";

export default function MessageComposer({ disabled, onSend, onTyping }) {
  const [text, setText] = useState("");
  const [pendingImage, setPendingImage] = useState(null); // { url, isUploading }
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef(null);

  const handleTextChange = (e) => {
    setText(e.target.value);
    onTyping?.();
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPendingImage({ url: URL.createObjectURL(file), isUploading: true });
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "clubs");
      const res = await api.postForm("/api/upload", formData);
      setPendingImage({ url: res.data.url, isUploading: false });
    } catch {
      setPendingImage(null);
    }
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && !pendingImage) return;
    if (pendingImage?.isUploading || isSending) return;

    setIsSending(true);
    const imageUrl = pendingImage?.url || undefined;
    setText("");
    setPendingImage(null);

    try {
      await onSend({ content: trimmed, imageUrl });
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-white/10 bg-black/40 backdrop-blur-md px-4 pt-2.5 pb-4">
      {pendingImage && (
        <div className="relative inline-block mb-2 ml-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pendingImage.url} alt="" className="w-16 h-16 rounded-xl object-cover border border-white/10" />
          {pendingImage.isUploading && (
            <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent spin-slow" />
            </div>
          )}
          <button
            onClick={() => setPendingImage(null)}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-800 border border-zinc-600 text-white text-[10px] flex items-center justify-center"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="w-10 h-10 flex-shrink-0 rounded-full border border-white/10 text-zinc-400 flex items-center justify-center hover:text-[#d4b38a] hover:border-[#d4b38a]/40 transition-colors disabled:opacity-40"
        >
          <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V6.75A2.25 2.25 0 015.25 4.5h13.5A2.25 2.25 0 0121 6.75v10.5M3 16.5a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 16.5M3 16.5l5.47-5.47a1.5 1.5 0 012.12 0l3.4 3.4a1.5 1.5 0 002.12 0l1.4-1.4a1.5 1.5 0 012.12 0L21 16.5" />
          </svg>
        </button>

        <textarea
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={1}
          placeholder={disabled ? "This chat has expired" : "Message..."}
          className="flex-1 resize-none bg-zinc-900/60 border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#d4b38a]/50 transition-colors max-h-24 disabled:opacity-50"
        />

        <button
          onClick={handleSend}
          disabled={disabled || isSending || (!text.trim() && !pendingImage)}
          className="w-10 h-10 flex-shrink-0 rounded-full bg-[#d4b38a] text-[#0c0c0c] flex items-center justify-center hover:bg-[#c4a378] active:scale-95 transition-all disabled:opacity-40"
        >
          {isSending ? (
            <span className="w-4 h-4 rounded-full border-2 border-[#0c0c0c] border-t-transparent spin-slow" />
          ) : (
            <svg className="w-[18px] h-[18px] -rotate-45 translate-x-[1px]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M3.4 20.4l17.45-8.35a.5.5 0 000-.9L3.4 2.8a.5.5 0 00-.7.55l1.9 7.15 10.4 1.5-10.4 1.5-1.9 7.15a.5.5 0 00.7.55z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
