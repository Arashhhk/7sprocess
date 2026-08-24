import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";
import { clearAuthCookies, extractRefreshToken } from "@/lib/cookies";

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();

  const rawRefreshToken = extractRefreshToken(request);
  await authService.logout(rawRefreshToken);

  const response = apiSuccess(null, "Logged out successfully");
  return clearAuthCookies(response);
});
