import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { categoryService } from "@/services/category.service";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async () => {
  await connectToDatabase();
  const categories = await categoryService.list({ activeOnly: true });
  return apiSuccess(categories, "Categories fetched");
});
