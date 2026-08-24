import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateQuery } from "@/middleware/validate.middleware";
import { reviewQuerySchema } from "@/validators/review.validator";
import { parseListQuery } from "@/lib/paginate";
import { reviewService } from "@/services/review.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, reviewQuerySchema);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await reviewService.adminList({ page, limit, skip, status: query.status });

  return apiSuccess(
    result.items,
    "Reviews fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
