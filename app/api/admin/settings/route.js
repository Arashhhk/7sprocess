import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { updateSettingsSchema } from "@/validators/settings.validator";
import { settingsService } from "@/services/settings.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const settings = await settingsService.get();
  return apiSuccess(settings, "Settings fetched");
});

export const PATCH = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);

  const data = await validateBody(request, updateSettingsSchema);
  const settings = await settingsService.update(data);

  await logAdminAction(request, admin, {
    action: "settings.update",
    targetType: "Settings",
    targetId: settings._id,
    metadata: data,
  });

  return apiSuccess(settings, "Settings updated");
});
