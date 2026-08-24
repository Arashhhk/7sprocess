import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateQuery } from "@/middleware/validate.middleware";
import { createProductSchema, productQuerySchema } from "@/validators/product.validator";
import { parseListQuery } from "@/lib/paginate";
import { productService } from "@/services/product.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated, apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, productQuerySchema);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  const result = await productService.list({
    page,
    limit,
    skip,
    sort,
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    isAvailable: query.isAvailable, // undefined = include both available/unavailable
    tag: query.tag,
  });

  return apiSuccess(
    result.items,
    "Products fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);

  const data = await validateBody(request, createProductSchema);
  const product = await productService.create(data);

  await logAdminAction(request, admin, {
    action: "product.create",
    targetType: "Product",
    targetId: product._id,
    metadata: { name: product.name },
  });

  return apiCreated(product, "Product created");
});
