import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { suspendUserSchema } from "@/validators/user.validator";
import { userService } from "@/services/user.service";
import { logAdminAction } from "@/lib/auditLog";
import { AppError } from "@/lib/apiError";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  if (id === admin._id.toString()) {
    throw AppError.badRequest("You cannot suspend your own account");
  }
  const data = await validateBody(request, suspendUserSchema);

  const user = await userService.suspend(id, data);

  await logAdminAction(request, admin, {
    action: "user.suspend",
    targetType: "User",
    targetId: id,
    metadata: data,
  });

  return apiSuccess(user, "User suspended");
});
