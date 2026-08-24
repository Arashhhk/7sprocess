import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { validateBody } from "@/middleware/validate.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { registerSchema } from "@/validators/auth.validator";
import { authService } from "@/services/auth.service";
import { apiCreated } from "@/lib/apiResponse";
import { setAuthCookies } from "@/lib/cookies";

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "auth-register", max: 10, windowMs: 60_000 });
  await connectToDatabase();

  const data = await validateBody(request, registerSchema);
  const meta = {
    userAgent: request.headers.get("user-agent"),
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  };

  const { user, accessToken, refreshToken } = await authService.register(data, meta);

  const response = apiCreated({ user, accessToken, refreshToken }, "Account created successfully");
  return setAuthCookies(response, { accessToken, refreshToken });
});
