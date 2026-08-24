import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { notificationService } from "@/services/notification.service";
import { apiSuccess } from "@/lib/apiResponse";

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const notification = await notificationService.markAsRead(id, user._id);
  return apiSuccess(notification, "Notification marked as read");
});
