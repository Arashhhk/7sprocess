import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { inventoryService } from "@/services/inventory.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { productId } = await params;
  await validateParam(productId, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await inventoryService.listForProduct(productId, { page, limit, skip });

  return apiSuccess(
    result.items,
    "Product inventory history fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
