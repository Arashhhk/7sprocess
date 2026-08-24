import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { orderService } from "@/services/order.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * POST /api/admin/orders/[id]/restore
 * "Undo Delivered" -- Admin-only. Puts an accidentally-delivered order
 * back into the active Order Screen queue (READY). The order is never deleted;
 * all original data and its full status history (including having been
 * briefly marked Delivered) are preserved for history/analytics.
 */
export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const order = await orderService.restoreDelivered(id, admin);

  await logAdminAction(request, admin, {
    action: "order.restored",
    targetType: "Order",
    targetId: id,
  });

  return apiSuccess(order, "Order restored to the active order queue");
});
