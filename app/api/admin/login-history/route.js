import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { parseListQuery } from "@/lib/paginate";
import { loginHistoryRepository } from "@/repositories/loginHistory.repository";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const filter = {};
  const success = searchParams.get("success");
  if (success !== null) filter.success = success === "true";

  const result = await loginHistoryRepository.list({ skip, limit, filter });

  return apiSuccess(
    result.items,
    "Login history fetched",
    200,
    buildPaginationMeta({ page, limit, total: result.total })
  );
});
