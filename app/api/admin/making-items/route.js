import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { createMakingItemSchema } from "@/validators/makingItem.validator";
import { makingItemService } from "@/services/makingItem.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated, apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);
  const items = await makingItemService.list();
  return apiSuccess(items, "Making items fetched");
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const data = await validateBody(request, createMakingItemSchema);
  const item = await makingItemService.create(data);

  await logAdminAction(request, admin, {
    action: "making_item.create",
    targetType: "MakingItem",
    targetId: item._id,
    metadata: { name: item.name },
  });

  return apiCreated(item, "Making item created");
});
