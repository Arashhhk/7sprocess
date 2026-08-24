import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateDiscountSchema } from "@/validators/discount.validator";
import { discountService } from "@/services/discount.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const discount = await discountService.getById(id);
  return apiSuccess(discount, "Discount fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const data = await validateBody(request, updateDiscountSchema);

  const discount = await discountService.update(id, data);

  await logAdminAction(request, admin, {
    action: "discount.update",
    targetType: "Discount",
    targetId: id,
    metadata: data,
  });

  return apiSuccess(discount, "Discount updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await discountService.remove(id);

  await logAdminAction(request, admin, {
    action: "discount.delete",
    targetType: "Discount",
    targetId: id,
  });

  return apiSuccess(null, "Discount deleted");
});
