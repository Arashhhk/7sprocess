import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { parseListQuery } from "@/lib/paginate";
import { paymentRepository } from "@/repositories/payment.repository";
import { apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip } = parseListQuery(searchParams);

  const filter = {};
  const status = searchParams.get("status");
  if (status) filter.status = status;
  const provider = searchParams.get("provider");
  if (provider) filter.provider = provider;

  const { items, total } = await paymentRepository.list({ skip, limit, filter });

  return apiSuccess(items, "Payments fetched", 200, buildPaginationMeta({ page, limit, total }));
});
