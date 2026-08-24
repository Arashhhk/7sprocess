import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { reviewService } from "@/services/review.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await reviewService.listForProduct(id, { page, limit, skip });

  return apiSuccess(
    result.items,
    "Reviews fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
