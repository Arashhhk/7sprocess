import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { chatService } from "@/services/chat.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  const rooms = await chatService.listMyRooms(user._id);
  return apiSuccess(rooms, "Active chat rooms fetched");
});
