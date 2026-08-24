import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { createInventoryItemSchema } from "@/validators/inventory.validator";
import { inventoryService } from "@/services/inventory.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated } from "@/lib/apiResponse";

/**
 * POST /api/admin/inventory/products
 * Creates a brand-new inventory-only item (name + starting quantity) --
 * the piece that was missing: Admin > Inventory could previously only
 * restock/adjust EXISTING products, never create a new one directly.
 * No category or sale price required, since this is meant for raw
 * ingredients tracked purely for `use` deduction, not sold on the Menu.
 */
export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const data = await validateBody(request, createInventoryItemSchema);

  const product = await inventoryService.createInventoryItem({ ...data, adminId: admin._id });

  await logAdminAction(request, admin, {
    action: "inventory.item.create",
    targetType: "Product",
    targetId: product._id,
    metadata: { name: data.name, initialStock: data.initialStock },
  });

  return apiCreated(product, "Inventory item created");
});
