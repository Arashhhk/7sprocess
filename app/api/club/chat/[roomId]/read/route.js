import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { chatService } from "@/services/chat.service";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  await chatService.markRead(roomId, user._id);
  return apiSuccess(null, "Messages marked as read");
});
