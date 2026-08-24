import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { updateCartItemSchema } from "@/validators/cart.validator";
import { cartService } from "@/services/cart.service";
import { apiSuccess } from "@/lib/apiResponse";

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { itemId } = await params;
  const { quantity } = await validateBody(request, updateCartItemSchema);

  const { cart, summary } = await cartService.updateItemQuantity(user._id, itemId, quantity);
  return apiSuccess({ cart, summary }, "Cart item updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { itemId } = await params;

  const { cart, summary } = await cartService.removeItem(user._id, itemId);
  return apiSuccess({ cart, summary }, "Cart item removed");
});
