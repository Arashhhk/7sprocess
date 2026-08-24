import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { orderScreenSettingsSchema } from "@/validators/orderScreen.validator";
import { orderScreenService } from "@/services/orderScreen.service";
import { settingsRepository } from "@/repositories/settings.repository";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * PATCH /api/admin/settings/order-screen
 * Admin-only. Separate from the generic /api/admin/settings route because
 * changing the password needs hashing (never stored/returned in
 * plaintext) instead of a direct field passthrough.
 */
export const PATCH = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { newPassword, mode } = await validateBody(request, orderScreenSettingsSchema);

  if (newPassword) {
    await orderScreenService.setPassword(newPassword);
    await logAdminAction(request, admin, { action: "order_screen.password.change", targetType: "Settings" });
  }
  if (mode) {
    await orderScreenService.setMode(mode);
    await logAdminAction(request, admin, {
      action: "order_screen.mode.change",
      targetType: "Settings",
      metadata: { mode },
    });
  }

  const settings = await settingsRepository.getSingleton();
  return apiSuccess(
    { orderScreenMode: settings.orderScreenMode, hasPassword: Boolean(settings.orderScreenPasswordUpdatedAt) },
    "Order Screen settings updated"
  );
});
