import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateQuery } from "@/middleware/validate.middleware";
import { orderQuerySchema } from "@/validators/order.validator";
import { parseListQuery } from "@/lib/paginate";
import { orderService } from "@/services/order.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, orderQuerySchema);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  const result = await orderService.adminList({
    page,
    limit,
    skip,
    sort,
    status: query.status,
    paymentStatus: query.paymentStatus,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
    q: query.q,
  });

  return apiSuccess(
    result.items,
    "Orders fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
