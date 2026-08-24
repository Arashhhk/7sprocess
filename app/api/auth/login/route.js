import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { loginSchema } from "@/validators/auth.validator";
import { authService } from "@/services/auth.service";
import { apiSuccess } from "@/lib/apiResponse";
import { setAuthCookies } from "@/lib/cookies";

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "auth-login", max: 15, windowMs: 60_000 });
  await connectToDatabase();

  const data = await validateBody(request, loginSchema);
  const meta = {
    userAgent: request.headers.get("user-agent"),
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  };

  const { user, accessToken, refreshToken } = await authService.login(data, meta);

  const response = apiSuccess({ user, accessToken, refreshToken }, "Logged in successfully");
  return setAuthCookies(response, { accessToken, refreshToken });
});
