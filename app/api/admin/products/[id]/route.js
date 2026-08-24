import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateProductSchema } from "@/validators/product.validator";
import { productService } from "@/services/product.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const product = await productService.getById(id);
  return apiSuccess(product, "Product fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const data = await validateBody(request, updateProductSchema);

  const product = await productService.update(id, data);

  await logAdminAction(request, admin, {
    action: "product.update",
    targetType: "Product",
    targetId: id,
    metadata: data,
  });

  return apiSuccess(product, "Product updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await productService.remove(id);

  await logAdminAction(request, admin, {
    action: "product.delete",
    targetType: "Product",
    targetId: id,
  });

  return apiSuccess(null, "Product deleted");
});
