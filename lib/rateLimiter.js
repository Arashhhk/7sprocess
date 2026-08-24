import { env } from "@/config/env";
import { AppError } from "@/lib/apiError";

/**
 * A simple in-memory fixed-window rate limiter keyed by (ip + bucket name).
 *
 * NOTE: this is process-local. It's correct and sufficient for a single
 * server instance / a single serverless container that stays warm, which is
 * fine for most small-to-medium deployments. If you scale horizontally
 * across multiple instances, swap the `store` Map below for a shared store
 * (e.g. Redis / Upstash) — every other part of the app is unaffected because
 * callers only ever interact with `rateLimit()`.
 */
const store = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) store.delete(key);
  }
}, 5 * 60_000).unref?.();

/**
 * @param {Request} request
 * @param {{ bucket: string, max?: number, windowMs?: number }} options
 */
export function rateLimit(request, { bucket, max = env.RATE_LIMIT_MAX, windowMs = env.RATE_LIMIT_WINDOW_MS } = {}) {
  const ip = getClientIp(request);
  const key = `${bucket}:${ip}`;
  const now = Date.now();

  let entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    store.set(key, entry);
  }

  entry.count += 1;

  if (entry.count > max) {
    const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
    throw new AppError(
      "Too many requests, please try again later.",
      429,
      "TOO_MANY_REQUESTS",
      { retryAfterSeconds }
    );
  }
}

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}
