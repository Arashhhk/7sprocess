import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateOrderStatusSchema } from "@/validators/order.validator";
import { orderService } from "@/services/order.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const order = await orderService.getById(id);
  return apiSuccess(order, "Order fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const { status, note } = await validateBody(request, updateOrderStatusSchema);

  const order = await orderService.updateStatus(id, status, note);

  await logAdminAction(request, admin, {
    action: "order.status.update",
    targetType: "Order",
    targetId: id,
    metadata: { status, note },
  });

  return apiSuccess(order, "Order status updated");
});
