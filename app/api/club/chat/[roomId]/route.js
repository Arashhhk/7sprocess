import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { sendMessageSchema } from "@/validators/club.validator";
import { parseListQuery } from "@/lib/paginate";
import { chatService } from "@/services/chat.service";
import { apiCreated, apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams, { defaultSort: "createdAt" });

  const result = await chatService.listMessages(roomId, user._id, { page, limit, skip });

  return apiSuccess(
    result.items,
    "Messages fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const POST = withErrorHandler(async (request, { params }) => {
  applyRateLimit(request, { bucket: "chat-send", max: 60, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);
  const payload = await validateBody(request, sendMessageSchema);

  const message = await chatService.sendMessage(roomId, user._id, payload);
  return apiCreated(message, "Message sent");
});
