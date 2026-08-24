import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { parseListQuery } from "@/lib/paginate";
import { clubService } from "@/services/club.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

/**
 * GET /api/admin/club
 * Every user currently holding a valid (unexpired) Club access token —
 * i.e. who is inside the Club room right now, and how they got in
 * (real order vs. Demo Mode).
 */
export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip, sort } = parseListQuery(searchParams);

  const { items, total } = await clubService.adminListActive({ page, limit, skip, sort });

  return apiSuccess(items, "Active Club members fetched", 200, buildPaginationMeta({ page, limit, total }));
});
