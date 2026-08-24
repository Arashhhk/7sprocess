import { z } from "zod";
import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody, validateQuery } from "@/middleware/validate.middleware";
import { objectIdSchema, paginationSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { favoriteService } from "@/services/favorite.service";
import { apiCreated, apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

const addFavoriteSchema = z.object({ productId: objectIdSchema });

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const { searchParams } = new URL(request.url);
  await validateQuery(searchParams, paginationSchema);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await favoriteService.list({ userId: user._id, page, limit, skip });

  return apiSuccess(
    result.items,
    "Favorites fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { productId } = await validateBody(request, addFavoriteSchema);

  const favorite = await favoriteService.add(user._id, productId);
  return apiCreated(favorite, "Added to favorites");
});
