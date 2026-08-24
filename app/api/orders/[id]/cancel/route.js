import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { orderService } from "@/services/order.service";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const order = await orderService.cancelByUser(id, user._id);
  return apiSuccess(order, "Order cancelled");
});
