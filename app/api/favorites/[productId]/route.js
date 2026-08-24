import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { favoriteService } from "@/services/favorite.service";
import { apiSuccess } from "@/lib/apiResponse";

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { productId } = await params;
  await validateParam(productId, objectIdSchema);

  await favoriteService.remove(user._id, productId);
  return apiSuccess(null, "Removed from favorites");
});
