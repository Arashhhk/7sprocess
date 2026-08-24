import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody, validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateCategorySchema } from "@/validators/category.validator";
import { categoryService } from "@/services/category.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const category = await categoryService.getById(id);
  return apiSuccess(category, "Category fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);
  const data = await validateBody(request, updateCategorySchema);

  const category = await categoryService.update(id, data);

  await logAdminAction(request, admin, {
    action: "category.update",
    targetType: "Category",
    targetId: id,
    metadata: data,
  });

  return apiSuccess(category, "Category updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  await categoryService.remove(id);

  await logAdminAction(request, admin, {
    action: "category.delete",
    targetType: "Category",
    targetId: id,
  });

  return apiSuccess(null, "Category deleted");
});
