import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateQuery } from "@/middleware/validate.middleware";
import { searchQuerySchema } from "@/validators/product.validator";
import { parseListQuery } from "@/lib/paginate";
import { productService } from "@/services/product.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, searchQuerySchema);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await productService.search({ query: query.q, page, limit, skip });

  return apiSuccess(
    result.items,
    "Search results",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
