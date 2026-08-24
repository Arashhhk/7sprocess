import { requireAuth } from "@/middleware/auth.middleware";
import { AppError } from "@/lib/apiError";
import { ROLES } from "@/config/constants";
import { settingsRepository } from "@/repositories/settings.repository";

/**
 * Ensures the requester is authenticated AND has one of the allowed roles.
 *
 *   const user = await requireRole(request, [ROLES.ADMIN]);
 */
export async function requireRole(request, allowedRoles = []) {
  const user = await requireAuth(request);
  if (!allowedRoles.includes(user.role)) {
    throw AppError.forbidden("You do not have permission to perform this action");
  }
  return user;
}

/**
 * Same as requireRole([ADMIN]), with one addition: if
 * Settings.adminDemoMode is on, a GET request is let through for ANYONE
 * -- no login required -- as a read-only viewer, so the admin panel can
 * be shown off without handing out real credentials.
 *
 * This is intentionally centralized here rather than touched per-route:
 * every admin API route already calls requireAdmin, so gating on
 * `request.method === "GET"` covers every read endpoint at once, while
 * every mutating method (POST/PATCH/PUT/DELETE) always falls through to
 * the real `requireRole` check below and requires a genuine admin
 * session no matter what. That includes anything that would touch the
 * admin account itself -- there is no path, demo mode or not, by which
 * the panel can modify the real admin user; only a direct database edit
 * can do that.
 */
export async function requireAdmin(request) {
  try {
    return await requireRole(request, [ROLES.ADMIN]);
  } catch (error) {
    if (request.method === "GET") {
      const settings = await settingsRepository.getSingleton();
      if (settings.adminDemoMode) {
        return { _id: null, role: ROLES.ADMIN, name: "Demo Viewer", isDemoViewer: true };
      }
    } else {
      // Give a clearer message than the generic 403 when the reason is
      // specifically "this is a live demo, not a real login."
      const settings = await settingsRepository.getSingleton();
      if (settings.adminDemoMode) {
        throw AppError.forbidden("This is a live demo of the admin panel — changes aren't saved here.");
      }
    }
    throw error;
  }
}
