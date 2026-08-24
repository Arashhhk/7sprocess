import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { settingsRepository } from "@/repositories/settings.repository";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * GET /api/settings/admin-demo-mode -- public, no auth. Deliberately
 * returns ONLY this one flag (not the full Settings document) so an
 * anonymous visitor can check whether they're allowed to preview the
 * admin panel without exposing any other operational config.
 */
export const GET = withErrorHandler(async () => {
  await connectToDatabase();
  const settings = await settingsRepository.getSingleton();
  return apiSuccess({ adminDemoMode: settings.adminDemoMode }, "Admin demo mode status");
});
