import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { parseListQuery } from "@/lib/paginate";
import { notificationService } from "@/services/notification.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);
  const unreadOnly = searchParams.get("unreadOnly") === "true";

  const result = await notificationService.list({ userId: user._id, page, limit, skip, unreadOnly });

  return apiSuccess(
    result.items,
    "Notifications fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const PATCH = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  await notificationService.markAllAsRead(user._id);
  return apiSuccess(null, "All notifications marked as read");
});
