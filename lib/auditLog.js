import { auditLogRepository } from "@/repositories/auditLog.repository";
import { logger } from "@/lib/logger";

/**
 * Records an admin action to the permanent audit log. Called from admin
 * route handlers right after a mutation succeeds.
 *
 *   await logAdminAction(request, admin, {
 *     action: "order.status.update",
 *     targetType: "Order",
 *     targetId: order._id,
 *     metadata: { from: "pending", to: "paid" },
 *   });
 *
 * Never throws — a logging failure should never break the actual admin
 * action that already succeeded.
 */
export async function logAdminAction(request, admin, { action, targetType, targetId = null, metadata = null }) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const userAgent = request.headers.get("user-agent") ?? null;

    await auditLogRepository.create({
      admin: admin._id,
      action,
      targetType,
      targetId,
      metadata,
      ip,
      userAgent,
    });
  } catch (error) {
    logger.error("Failed to record audit log entry", { action, error: error.message });
  }
}

/**
 * Same shape as logAdminAction, for actions a regular (non-admin) customer
 * takes that still belong in the audit trail -- e.g. placing an order.
 * `admin` doubles as a generic "who did it" reference; naming stays as-is
 * elsewhere to avoid touching unrelated call sites.
 */
export async function logUserAction(request, user, { action, targetType, targetId = null, metadata = null }) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const userAgent = request.headers.get("user-agent") ?? null;

    await auditLogRepository.create({
      admin: user._id,
      action,
      targetType,
      targetId,
      metadata,
      ip,
      userAgent,
    });
  } catch (error) {
    logger.error("Failed to record audit log entry", { action, error: error.message });
  }
}

/**
 * Same as logAdminAction, but for actions taken through the Order Screen's
 * shared password (no individual login, so no User to reference).
 * `actorLabel` identifies the actor generically instead.
 */
export async function logOrderScreenAction(request, { action, targetType, targetId = null, metadata = null }) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const userAgent = request.headers.get("user-agent") ?? null;

    await auditLogRepository.create({
      admin: null,
      actorLabel: "Order Screen",
      action,
      targetType,
      targetId,
      metadata,
      ip,
      userAgent,
    });
  } catch (error) {
    logger.error("Failed to record audit log entry", { action, error: error.message });
  }
}
