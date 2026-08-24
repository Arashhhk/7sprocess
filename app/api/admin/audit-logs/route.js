import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { auditLogRepository } from "@/repositories/auditLog.repository";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const filter = {};
  const adminId = searchParams.get("admin");
  if (adminId) {
    await validateParam(adminId, objectIdSchema);
    filter.admin = adminId;
  }
  const action = searchParams.get("action");
  if (action) filter.action = { $regex: action, $options: "i" };

  const result = await auditLogRepository.list({ skip, limit, filter });

  return apiSuccess(
    result.items,
    "Audit logs fetched",
    200,
    buildPaginationMeta({ page, limit, total: result.total })
  );
});
