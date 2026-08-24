import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { changePasswordSchema } from "@/validators/auth.validator";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";
import { clearAuthCookies } from "@/lib/cookies";

export const PATCH = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const data = await validateBody(request, changePasswordSchema);

  await authService.changePassword(user._id, data);

  // All refresh sessions were revoked server-side; clear this device's
  // cookies too so the client is forced through a fresh login.
  const response = apiSuccess(null, "Password changed. Please log in again.");
  return clearAuthCookies(response);
});
