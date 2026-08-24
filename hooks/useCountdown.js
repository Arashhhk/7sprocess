"use client";

import { useEffect, useMemo, useState } from "react";

function formatRemaining(ms) {
  if (ms <= 0) return "Expired";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  if (minutes > 0) return `${minutes}m ${seconds}s left`;
  return `${seconds}s left`;
}

/**
 * Ticks once a second while the target is within `tickWindowMs` of "now"
 * (default: always tick) — used to drive live countdown badges without
 * needless re-renders for countdowns that are days away.
 */
export function useCountdown(targetDate, { urgentThresholdMs = 5 * 60_000 } = {}) {
  const target = targetDate ? new Date(targetDate).getTime() : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [target]);

  return useMemo(() => {
    if (!target) {
      return { label: "", msRemaining: Infinity, isExpired: false, isUrgent: false };
    }
    const msRemaining = target - now;
    return {
      label: formatRemaining(msRemaining),
      msRemaining,
      isExpired: msRemaining <= 0,
      isUrgent: msRemaining > 0 && msRemaining <= urgentThresholdMs,
    };
  }, [target, now, urgentThresholdMs]);
}
