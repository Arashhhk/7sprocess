import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { sendChatRequestSchema } from "@/validators/club.validator";
import { clubService } from "@/services/club.service";
import { apiCreated } from "@/lib/apiResponse";

/**
 * POST /api/club/requests
 * User A sends a chat request to User B. Both must currently be inside the
 * Club room (valid, unexpired access token).
 */
export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "club-chat-request", max: 20, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);
  const { toUserId } = await validateBody(request, sendChatRequestSchema);

  const chatRequest = await clubService.sendChatRequest(user._id, toUserId);
  return apiCreated(chatRequest, "Chat request sent");
});
