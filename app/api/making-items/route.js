import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { makingItemService } from "@/services/makingItem.service";
import { apiSuccess } from "@/lib/apiResponse";

/** GET /api/making-items -- public, only available items, for the customer-facing Making page. */
export const GET = withErrorHandler(async () => {
  await connectToDatabase();
  const items = await makingItemService.list({ availableOnly: true });
  return apiSuccess(items, "Making items fetched");
});
