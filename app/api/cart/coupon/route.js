import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { applyCouponSchema } from "@/validators/cart.validator";
import { cartService } from "@/services/cart.service";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { code } = await validateBody(request, applyCouponSchema);

  const { cart, summary } = await cartService.applyCoupon(user._id, code);
  return apiSuccess({ cart, summary }, "Coupon applied");
});

export const DELETE = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const { cart, summary } = await cartService.removeCoupon(user._id);
  return apiSuccess({ cart, summary }, "Coupon removed");
});
