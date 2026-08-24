import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireOrderScreenSession } from "@/middleware/orderScreen.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { orderScreenService } from "@/services/orderScreen.service";
import { logOrderScreenAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * POST /api/order-screen/orders/[id]/ready
 * Staff marks an order ready. Stays on the queue; fires the distinct
 * customer alert.
 */
export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireOrderScreenSession(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const order = await orderScreenService.markReady(id);

  await logOrderScreenAction(request, { action: "order.ready", targetType: "Order", targetId: id });

  return apiSuccess(order, "Order marked ready");
});
