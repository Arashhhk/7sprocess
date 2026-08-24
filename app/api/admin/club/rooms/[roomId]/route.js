import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { chatService } from "@/services/chat.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  const room = await chatService.adminGetRoom(roomId);
  return apiSuccess(room, "Chat room fetched");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { roomId } = await params;
  await validateParam(roomId, objectIdSchema);

  await chatService.adminDeleteRoom(roomId);

  await logAdminAction(request, admin, {
    action: "club.room.delete",
    targetType: "ChatRoom",
    targetId: roomId,
  });

  return apiSuccess(null, "Chat room deleted");
});
