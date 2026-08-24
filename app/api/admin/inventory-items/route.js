import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { createInventoryItemSchema } from "@/validators/inventoryItem.validator";
import { inventoryItemRepository } from "@/repositories/inventoryItem.repository";
import { inventoryService } from "@/services/inventory.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated, apiSuccess } from "@/lib/apiResponse";

/** GET /api/admin/inventory-items -- every raw ingredient, alphabetically. */
export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);
  const items = await inventoryItemRepository.list();
  return apiSuccess(items, "Inventory items fetched");
});

/**
 * POST /api/admin/inventory-items
 * Creates a brand-new raw ingredient (name + starting quantity), fully
 * separate from Product (Menu items) and MakingItem.
 */
export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const data = await validateBody(request, createInventoryItemSchema);

  const item = await inventoryService.createInventoryItem({ ...data, adminId: admin._id });

  await logAdminAction(request, admin, {
    action: "inventory_item.create",
    targetType: "InventoryItem",
    targetId: item._id,
    metadata: { name: data.name, initialStock: data.initialStock },
  });

  return apiCreated(item, "Inventory item created");
});
