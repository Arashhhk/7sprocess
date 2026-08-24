import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { parseListQuery } from "@/lib/paginate";
import { chatService } from "@/services/chat.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const filter = {};
  const activeOnly = searchParams.get("active");
  if (activeOnly === "true") {
    filter.isActive = true;
    filter.expiresAt = { $gt: new Date() };
  }

  const result = await chatService.adminListRooms({ page, limit, skip, filter });

  return apiSuccess(
    result.items,
    "Chat rooms fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
