import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { parseListQuery } from "@/lib/paginate";
import { chatService } from "@/services/chat.service";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams, { defaultSort: "createdAt" });

  const result = await chatService.adminListMessages(roomId, { page, limit, skip });

  return apiSuccess(
    result.items,
    "Messages fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});
