"use client";

import { usePullToRefresh } from "@/hooks/usePullToRefresh";

export default function PullToRefreshContainer({ onRefresh, children, className = "" }) {
  const { containerRef, pullDistance, isRefreshing, handlers } = usePullToRefresh(onRefresh);

  return (
    <div
      ref={containerRef}
      className={`h-full overflow-y-auto ${className}`}
      {...handlers}
    >
      <div
        className="ptr-indicator flex items-center justify-center overflow-hidden"
        style={{ height: pullDistance, opacity: pullDistance > 8 ? 1 : 0 }}
      >
        <div
          className={`h-6 w-6 rounded-full border-2 border-[#d4b38a] border-t-transparent ${
            isRefreshing || pullDistance >= 64 ? "spin-slow" : ""
          }`}
          style={{ transform: `rotate(${pullDistance * 3}deg)` }}
        />
      </div>
      {children}
    </div>
  );
}
