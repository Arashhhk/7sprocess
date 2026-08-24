import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireOrderScreenSession } from "@/middleware/orderScreen.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { orderScreenService } from "@/services/orderScreen.service";
import { logOrderScreenAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * POST /api/order-screen/orders/[id]/delivered
 * Staff marks an order delivered once the customer has picked it up. This
 * removes it from the live queue (Section 10's Restore can bring it back
 * if this was clicked by mistake).
 */
export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireOrderScreenSession(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const order = await orderScreenService.markDelivered(id);

  await logOrderScreenAction(request, { action: "order.delivered", targetType: "Order", targetId: id });

  return apiSuccess(order, "Order marked delivered");
});
