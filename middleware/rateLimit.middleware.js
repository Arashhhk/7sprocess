import { rateLimit } from "@/lib/rateLimiter";

/**
 * Applies rate limiting for a named bucket (e.g. "auth-login",
 * "auth-register"). Throws AppError(429) when the caller's IP has exceeded
 * the configured threshold within the current window.
 */
export function applyRateLimit(request, options) {
  rateLimit(request, options);
}
