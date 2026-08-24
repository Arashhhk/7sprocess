import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { orderScreenLoginSchema } from "@/validators/orderScreen.validator";
import { orderScreenService } from "@/services/orderScreen.service";
import { setOrderScreenSessionCookie } from "@/lib/orderScreenAuth";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * POST /api/order-screen/login
 * Verifies the shared Order Screen password and, on success, sets a
 * session-scoped cookie unlocking the screen for this browser.
 */
export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "order-screen-login", max: 10, windowMs: 60_000 });
  await connectToDatabase();
  const { password } = await validateBody(request, orderScreenLoginSchema);

  const token = await orderScreenService.login(password);

  const response = apiSuccess(null, "Order Screen unlocked");
  return setOrderScreenSessionCookie(response, token);
});
