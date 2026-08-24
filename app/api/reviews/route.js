import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { createReviewSchema } from "@/validators/review.validator";
import { reviewService } from "@/services/review.service";
import { apiCreated } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "review-create", max: 10, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);
  const { productId, rating, comment } = await validateBody(request, createReviewSchema);

  const review = await reviewService.create(user._id, { productId, rating, comment });
  return apiCreated(review, "Review submitted — pending approval");
});
