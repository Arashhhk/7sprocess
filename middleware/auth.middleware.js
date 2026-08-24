import { verifyAccessToken } from "@/lib/jwt";
import { extractAccessToken } from "@/lib/cookies";
import { AppError } from "@/lib/apiError";
import { userRepository } from "@/repositories/user.repository";

/**
 * Verifies the request's access token and returns the authenticated user.
 * Throws AppError(401) if missing/invalid/expired, or if the account has
 * been deactivated.
 *
 * Usage inside a route handler:
 *   const user = await requireAuth(request);
 */
export async function requireAuth(request) {
  const token = extractAccessToken(request);
  if (!token) {
    throw AppError.unauthorized("Authentication required");
  }

  const decoded = verifyAccessToken(token);

  const user = await userRepository.findById(decoded.sub);
  if (!user || user.isDeleted) {
    throw AppError.unauthorized("User no longer exists");
  }
  if (!user.isActive) {
    throw AppError.forbidden("This account has been deactivated");
  }
  if (user.accountStatus === "banned") {
    throw AppError.forbidden("This account has been banned");
  }
  if (user.accountStatus === "suspended") {
    const stillSuspended = !user.suspendedUntil || user.suspendedUntil > new Date();
    if (stillSuspended) {
      throw AppError.forbidden(
        user.suspendedUntil
          ? `This account is suspended until ${user.suspendedUntil.toISOString()}`
          : "This account is suspended"
      );
    }
  }

  return user;
}

/**
 * Same as requireAuth, but returns null instead of throwing when there is no
 * token — useful for endpoints that behave differently for guests vs.
 * logged-in users (e.g. product listing showing "isFavorited").
 */
export async function optionalAuth(request) {
  const token = extractAccessToken(request);
  if (!token) return null;

  try {
    const decoded = verifyAccessToken(token);
    const user = await userRepository.findById(decoded.sub);
    if (!user || !user.isActive || user.isDeleted) return null;
    if (user.accountStatus === "banned") return null;
    if (user.accountStatus === "suspended" && (!user.suspendedUntil || user.suspendedUntil > new Date())) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}
