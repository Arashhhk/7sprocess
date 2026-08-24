import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateQuery } from "@/middleware/validate.middleware";
import { productQuerySchema } from "@/validators/product.validator";
import { parseListQuery } from "@/lib/paginate";
import { productService } from "@/services/product.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, productQuerySchema);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  // Storefront should only ever see available products.
  const result = await productService.list({
    page,
    limit,
    skip,
    sort,
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    isAvailable: query.isAvailable ?? true,
    tag: query.tag,
  });

  return apiSuccess(
    result.items,
    "Products fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
