import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { categoryService } from "@/services/category.service";
import { apiSuccess } from "@/lib/apiResponse";

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const { id } = await params;

  const category = OBJECT_ID_RE.test(id)
    ? await categoryService.getById(id)
    : await categoryService.getBySlug(id);

  return apiSuccess(category, "Category fetched");
});
