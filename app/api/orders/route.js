import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateQuery } from "@/middleware/validate.middleware";
import { orderQuerySchema } from "@/validators/order.validator";
import { parseListQuery } from "@/lib/paginate";
import { orderService } from "@/services/order.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const { searchParams } = new URL(request.url);
  await validateQuery(searchParams, orderQuerySchema);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  const result = await orderService.getHistory(user._id, { page, limit, skip, sort });

  return apiSuccess(
    result.items,
    "Order history fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
