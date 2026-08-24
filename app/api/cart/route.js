import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { addCartItemSchema } from "@/validators/cart.validator";
import { cartService } from "@/services/cart.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const { cart, summary } = await cartService.getCart(user._id);
  return apiSuccess({ cart, summary }, "Cart fetched");
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const payload = await validateBody(request, addCartItemSchema);

  const { cart, summary } = await cartService.addItem(user._id, payload);
  return apiSuccess({ cart, summary }, "Item added to cart", 201);
});

export const DELETE = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  await cartService.clear(user._id);
  return apiSuccess(null, "Cart cleared");
});
