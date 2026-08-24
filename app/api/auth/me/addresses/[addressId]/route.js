import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const { addressId } = await params;

  const updated = await authService.removeAddress(user._id, addressId);
  return apiSuccess(updated, "Address removed");
});
