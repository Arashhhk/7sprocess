import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { createDiscountSchema } from "@/validators/discount.validator";
import { parseListQuery } from "@/lib/paginate";
import { discountService } from "@/services/discount.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated, apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip, sort } = parseListQuery(searchParams);
  const isActive = searchParams.get("isActive");
  const filter = {};
  if (isActive !== null) filter.isActive = isActive === "true";

  const result = await discountService.list({ page, limit, skip, sort, filter });

  return apiSuccess(
    result.items,
    "Discounts fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);

  const data = await validateBody(request, createDiscountSchema);
  const discount = await discountService.create(data);

  await logAdminAction(request, admin, {
    action: "discount.create",
    targetType: "Discount",
    targetId: discount._id,
    metadata: { title: discount.title },
  });

  return apiCreated(discount, "Discount created");
});
