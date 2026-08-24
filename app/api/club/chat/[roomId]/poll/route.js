import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { chatService } from "@/services/chat.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  const { searchParams } = new URL(request.url);
  const sinceParam = searchParams.get("since");
  const since = sinceParam ? new Date(sinceParam) : null;

  const { room, messages, typingUserIds } = await chatService.pollRoom(roomId, user._id, since);

  return apiSuccess(
    {
      room,
      messages,
      typingUserIds,
      serverTime: new Date().toISOString(),
    },
    "Poll result"
  );
});
