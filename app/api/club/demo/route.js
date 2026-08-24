import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { clubService } from "@/services/club.service";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * POST /api/club/demo
 * Demo Mode ONLY (Settings.clubDemoMode) — lets any logged-in user enter
 * the Club without a real order, for demonstrating the project to
 * customers. Behaves exactly like an order-granted token once issued.
 */
export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "club-demo-enter", max: 10, windowMs: 60_000 });
  await connectToDatabase();
  const user = await requireAuth(request);

  const access = await clubService.enterDemo(user._id);
  return apiSuccess(access, "Demo Club access granted");
});
