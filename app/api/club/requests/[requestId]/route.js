import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { decideRequestSchema } from "@/validators/club.validator";
import { clubService } from "@/services/club.service";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * PATCH /api/club/requests/:requestId
 * User B accepts or rejects User A's chat request. Accepting opens a
 * private chat room; rejecting creates nothing.
 */
export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { requestId } = await params;
  await validateParam(requestId, objectIdSchema);
  const { decision } = await validateBody(request, decideRequestSchema);

  const result = await clubService.decideRequest(user._id, requestId, decision);
  return apiSuccess(result, decision === "accept" ? "Chat request accepted" : "Chat request rejected");
});
