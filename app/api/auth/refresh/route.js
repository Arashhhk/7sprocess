import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";
import { setAuthCookies, extractRefreshToken } from "@/lib/cookies";

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "auth-refresh", max: 30, windowMs: 60_000 });
  await connectToDatabase();

  const rawRefreshToken = extractRefreshToken(request);
  const meta = {
    userAgent: request.headers.get("user-agent"),
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  };

  const { user, accessToken, refreshToken } = await authService.refresh(rawRefreshToken, meta);

  const response = apiSuccess({ user, accessToken, refreshToken }, "Token refreshed");
  return setAuthCookies(response, { accessToken, refreshToken });
});
