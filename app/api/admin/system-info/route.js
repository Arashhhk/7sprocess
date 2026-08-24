import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { connectToDatabase } from "@/database/connection";
import { env } from "@/config/env";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  // Deliberately read-only and non-secret: this tells an admin *which*
  // provider is active and whether its credentials are configured, never
  // the credentials themselves. Changing any of this requires updating
  // environment variables and redeploying — not a form on this page — see
  // WHAT_I_MUST_DO_AFTER_YOU_FINISH.md for the exact steps.
  const info = {
    environment: env.NODE_ENV,
    uploadProvider: env.UPLOAD_PROVIDER,
    cloudinaryConfigured: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
    paymentProvider: env.PAYMENT_PROVIDER,
    stripeConfigured: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET),
    cronProtected: Boolean(env.CRON_SECRET),
    jwtAccessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    jwtRefreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
    rateLimitMax: env.RATE_LIMIT_MAX,
    rateLimitWindowMs: env.RATE_LIMIT_WINDOW_MS,
  };

  return apiSuccess(info, "System info fetched");
});
