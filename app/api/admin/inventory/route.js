import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateQuery } from "@/middleware/validate.middleware";
import { inventoryQuerySchema } from "@/validators/inventory.validator";
import { parseListQuery } from "@/lib/paginate";
import { inventoryService } from "@/services/inventory.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, inventoryQuerySchema);
  const { page, limit, skip } = parseListQuery(searchParams);

  const filter = {};
  if (query.product) filter.product = query.product;
  if (query.type) filter.type = query.type;

  const result = await inventoryService.listTransactions({ page, limit, skip, filter });

  return apiSuccess(
    result.items,
    "Inventory transactions fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
