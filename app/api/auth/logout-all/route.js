import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";
import { clearAuthCookies } from "@/lib/cookies";

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);

  await authService.logoutAllSessions(user._id);

  const response = apiSuccess(null, "Logged out of all sessions");
  return clearAuthCookies(response);
});
