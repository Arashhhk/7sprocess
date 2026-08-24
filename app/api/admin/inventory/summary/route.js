import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { inventoryService } from "@/services/inventory.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const daysParam = searchParams.get("days");
  const since = daysParam ? new Date(Date.now() - Number(daysParam) * 86_400_000) : undefined;

  const summary = await inventoryService.getSummary({ since });
  return apiSuccess(summary, "Inventory summary fetched");
});
