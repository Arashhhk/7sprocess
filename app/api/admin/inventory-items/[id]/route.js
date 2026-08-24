import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { inventoryService } from "@/services/inventory.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * DELETE /api/admin/inventory-items/[id]
 * If any Menu/Making item still lists this ingredient in its `use`
 * mapping, that ingredient is simply skipped (logged, not an error) at
 * checkout afterward -- see inventoryService.deductByUseIfEnabled.
 */
export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await inventoryService.deleteInventoryItem(id);

  await logAdminAction(request, admin, {
    action: "inventory_item.delete",
    targetType: "InventoryItem",
    targetId: id,
  });

  return apiSuccess(null, "Inventory item deleted");
});
