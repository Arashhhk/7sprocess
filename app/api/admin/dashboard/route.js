import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { dashboardService } from "@/services/dashboard.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const stats = await dashboardService.getStats();
  return apiSuccess(stats, "Dashboard statistics fetched");
});
