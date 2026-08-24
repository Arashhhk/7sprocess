import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { inventoryItemWriteOffSchema } from "@/validators/inventoryItem.validator";
import { inventoryService } from "@/services/inventory.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const { quantity, note } = await validateBody(request, inventoryItemWriteOffSchema.omit({ inventoryItemId: true }));

  const transaction = await inventoryService.recordInventoryItemDamaged({
    inventoryItemId: id,
    quantity,
    note,
    adminId: admin._id,
  });

  await logAdminAction(request, admin, {
    action: "inventory_item.damaged",
    targetType: "InventoryItem",
    targetId: id,
    metadata: { quantity, note },
  });

  return apiCreated(transaction, "Damaged stock recorded");
});
