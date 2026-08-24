"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import AdminIcon from "@/components/admin/AdminIcon";

function formatValue(value, format) {
  if (format === "currency") return `$${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  if (format === "percent") return `${Number(value || 0).toFixed(1)}%`;
  return Number(value || 0).toLocaleString("en-US");
}

export default function StatCard({ label, value, format = "number", icon, trend, tone = "default" }) {
  const valueRef = useRef(null);
  const wrapperRef = useRef({ n: 0 });
  const isText = format === "text";

  useEffect(() => {
    if (isText) {
      if (valueRef.current) valueRef.current.textContent = value || "—";
      return;
    }
    const target = Number(value) || 0;
    const obj = wrapperRef.current;
    gsap.to(obj, {
      n: target,
      duration: 0.9,
      ease: "power2.out",
      onUpdate: () => {
        if (valueRef.current) valueRef.current.textContent = formatValue(obj.n, format);
      },
    });
  }, [value, format, isText]);

  const toneClasses = {
    default: "border-white/10",
    warning: "border-amber-400/30",
    danger: "border-red-400/30",
    success: "border-emerald-400/30",
  };

  return (
    <div
      className={`animate-item rounded-2xl border bg-zinc-900/50 backdrop-blur-md p-4 shadow-lg ${toneClasses[tone]}`}
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-[10px] text-zinc-500 uppercase tracking-[0.15em] font-sans">{label}</p>
        {icon && (
          <span className="w-7 h-7 rounded-lg bg-[#d4b38a]/10 border border-[#d4b38a]/20 text-[#d4b38a] flex items-center justify-center flex-shrink-0">
            <AdminIcon name={icon} className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <p ref={valueRef} className="font-sans text-white text-2xl leading-tight">
        {isText ? "—" : formatValue(0, format)}
      </p>
      {trend !== undefined && trend !== null && (
        <p className={`text-[11px] mt-1 ${trend >= 0 ? "text-emerald-400" : "text-red-400"}`}>
          {trend >= 0 ? "+" : ""}
          {trend.toFixed(1)}% vs last period
        </p>
      )}
    </div>
  );
}
