import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { optionalAuth } from "@/middleware/auth.middleware";
import { productService } from "@/services/product.service";
import { apiSuccess } from "@/lib/apiResponse";

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const { id } = await params;
  const currentUser = await optionalAuth(request);

  const product = OBJECT_ID_RE.test(id)
    ? await productService.getById(id, currentUser?._id)
    : await productService.getBySlug(id, currentUser?._id);

  return apiSuccess(product, "Product fetched");
});
