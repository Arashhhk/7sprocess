import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { moderateReviewSchema } from "@/validators/review.validator";
import { reviewService } from "@/services/review.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const { status } = await validateBody(request, moderateReviewSchema);

  const review = await reviewService.moderate(id, status);

  await logAdminAction(request, admin, {
    action: `review.${status}`,
    targetType: "Review",
    targetId: id,
  });

  return apiSuccess(review, `Review ${status}`);
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await reviewService.remove(id);

  await logAdminAction(request, admin, {
    action: "review.delete",
    targetType: "Review",
    targetId: id,
  });

  return apiSuccess(null, "Review deleted");
});
