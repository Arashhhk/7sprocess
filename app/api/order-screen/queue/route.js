import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireOrderScreenSession } from "@/middleware/orderScreen.middleware";
import { orderScreenService } from "@/services/orderScreen.service";
import { apiSuccess } from "@/lib/apiResponse";

/** GET /api/order-screen/queue -- the live order queue for the Order Screen. */
export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireOrderScreenSession(request);

  const queue = await orderScreenService.getQueue();
  return apiSuccess(queue, "Order queue fetched");
});
