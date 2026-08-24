import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { paymentRepository } from "@/repositories/payment.repository";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const stats = await paymentRepository.stats();
  return apiSuccess(stats, "Payment stats fetched");
});
