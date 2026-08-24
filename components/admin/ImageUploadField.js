"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/apiClient";

export default function ImageUploadField({ images, onChange, folder = "products", multiple = true }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setIsUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", folder);
        const res = await api.postForm("/api/upload", formData);
        uploaded.push(res.data.url);
      }
      onChange(multiple ? [...images, ...uploaded] : uploaded.slice(0, 1));
    } finally {
      setIsUploading(false);
    }
  };

  const removeAt = (idx) => onChange(images.filter((_, i) => i !== idx));

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {images.map((url, idx) => (
          <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(idx)}
              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white text-[9px] flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="w-16 h-16 rounded-xl border border-dashed border-white/20 text-zinc-500 flex items-center justify-center hover:border-[#d4b38a]/40 hover:text-[#d4b38a] transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent spin-slow" />
          ) : (
            <span className="text-xl">+</span>
          )}
        </button>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={handleFiles} />
    </div>
  );
}
