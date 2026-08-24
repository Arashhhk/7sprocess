import { z } from "zod";
import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { orderService } from "@/services/order.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

const refundSchema = z.object({ reason: z.string().trim().max(300).optional() });

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const { reason } = await validateBody(request, refundSchema);

  const order = await orderService.refund(id, reason);

  await logAdminAction(request, admin, {
    action: "order.refund",
    targetType: "Order",
    targetId: id,
    metadata: { reason },
  });

  return apiSuccess(order, "Order refunded");
});
