import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateQuery } from "@/middleware/validate.middleware";
import { adminUserQuerySchema } from "@/validators/user.validator";
import { parseListQuery } from "@/lib/paginate";
import { userService } from "@/services/user.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const query = await validateQuery(searchParams, adminUserQuerySchema);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  const result = await userService.list({
    page,
    limit,
    skip,
    sort,
    role: query.role,
    q: query.q,
    accountStatus: query.accountStatus,
  });

  return apiSuccess(
    result.items,
    "Users fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
