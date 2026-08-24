import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { loginHistoryRepository } from "@/repositories/loginHistory.repository";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const result = await loginHistoryRepository.listByUser({ userId: id, skip, limit });

  return apiSuccess(
    result.items,
    "Login history fetched",
    200,
    buildPaginationMeta({ page, limit, total: result.total })
  );
});
