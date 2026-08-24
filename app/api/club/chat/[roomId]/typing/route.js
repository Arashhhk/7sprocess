import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { chatService } from "@/services/chat.service";
import { apiSuccess } from "@/lib/apiResponse";

export const PATCH = withErrorHandler(async (request, { params }) => {
  applyRateLimit(request, { bucket: "chat-typing", max: 120, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  await chatService.setTyping(roomId, user._id);
  return apiSuccess(null, "Typing status updated");
});
