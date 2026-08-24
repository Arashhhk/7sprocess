import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { stockAdjustmentSchema } from "@/validators/inventory.validator";
import { inventoryService } from "@/services/inventory.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const data = await validateBody(request, stockAdjustmentSchema);

  const transaction = await inventoryService.recordAdjustment({ ...data, adminId: admin._id });

  await logAdminAction(request, admin, {
    action: "inventory.adjustment",
    targetType: "Product",
    targetId: data.productId,
    metadata: { quantity: data.quantity, note: data.note },
  });

  return apiCreated(transaction, "Stock adjustment recorded");
});
