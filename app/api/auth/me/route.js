import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { updateProfileSchema } from "@/validators/auth.validator";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  return apiSuccess(user, "Profile fetched");
});

export const PATCH = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const data = await validateBody(request, updateProfileSchema);

  const updated = await authService.updateProfile(user._id, data);
  return apiSuccess(updated, "Profile updated");
});
