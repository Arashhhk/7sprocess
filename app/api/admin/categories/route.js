import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { createCategorySchema } from "@/validators/category.validator";
import { parseListQuery } from "@/lib/paginate";
import { categoryService } from "@/services/category.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated, apiSuccess, buildPaginationMeta } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  await requireAdmin(request);

  const { searchParams } = new URL(request.url);
  const { page, limit, skip, sort } = parseListQuery(searchParams, { defaultSort: "order" });

  const result = await categoryService.listPaginated({ page, limit, skip, sort });

  return apiSuccess(
    result.items,
    "Categories fetched",
    200,
    buildPaginationMeta({ page: result.page, limit: result.limit, total: result.total })
  );
});

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);

  const data = await validateBody(request, createCategorySchema);
  const category = await categoryService.create(data);

  await logAdminAction(request, admin, {
    action: "category.create",
    targetType: "Category",
    targetId: category._id,
    metadata: { title: category.title },
  });

  return apiCreated(category, "Category created");
});
