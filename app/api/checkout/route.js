import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { checkoutSchema } from "@/validators/order.validator";
import { orderService } from "@/services/order.service";
import { logUserAction } from "@/lib/auditLog";
import { apiCreated } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "checkout", max: 10, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);
  const data = await validateBody(request, checkoutSchema);

  const order = await orderService.checkout(user._id, data);

  await logUserAction(request, user, {
    action: "order.created",
    targetType: "Order",
    targetId: order._id,
    metadata: { orderNumber: order.orderNumber, total: order.total },
  });

  return apiCreated(order, "Order placed successfully");
});
