import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { replyReviewSchema } from "@/validators/review.validator";
import { reviewService } from "@/services/review.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const { reply } = await validateBody(request, replyReviewSchema);

  const review = await reviewService.reply(id, reply);

  await logAdminAction(request, admin, {
    action: "review.reply",
    targetType: "Review",
    targetId: id,
  });

  return apiSuccess(review, "Reply posted");
});
