import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateMakingItemSchema } from "@/validators/makingItem.validator";
import { makingItemService } from "@/services/makingItem.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const data = await validateBody(request, updateMakingItemSchema);

  const item = await makingItemService.update(id, data);

  await logAdminAction(request, admin, {
    action: "making_item.update",
    targetType: "MakingItem",
    targetId: id,
  });

  return apiSuccess(item, "Making item updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await makingItemService.remove(id);

  await logAdminAction(request, admin, {
    action: "making_item.delete",
    targetType: "MakingItem",
    targetId: id,
  });

  return apiSuccess(null, "Making item deleted");
});
