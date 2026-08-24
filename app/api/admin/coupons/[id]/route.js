import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateCouponSchema } from "@/validators/coupon.validator";
import { couponService } from "@/services/coupon.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const coupon = await couponService.getById(id);
  return apiSuccess(coupon, "Coupon fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const data = await validateBody(request, updateCouponSchema);

  const coupon = await couponService.update(id, data);

  await logAdminAction(request, admin, {
    action: "coupon.update",
    targetType: "Coupon",
    targetId: id,
    metadata: data,
  });

  return apiSuccess(coupon, "Coupon updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await couponService.remove(id);

  await logAdminAction(request, admin, {
    action: "coupon.delete",
    targetType: "Coupon",
    targetId: id,
  });

  return apiSuccess(null, "Coupon deleted");
});
