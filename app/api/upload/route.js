import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { applyRateLimit } from "@/middleware/rateLimit.middleware";
import { AppError } from "@/lib/apiError";
import { uploadService } from "@/services/upload";
import { apiCreated } from "@/lib/apiResponse";

const ALLOWED_FOLDERS = ["avatars", "products", "categories", "clubs", "misc"];

export const POST = withErrorHandler(async (request) => {
  applyRateLimit(request, { bucket: "upload", max: 20, windowMs: 60_000 });
  await connectToDatabase();
  await requireAuth(request);

  const formData = await request.formData();
  const file = formData.get("file");
  const requestedFolder = formData.get("folder");
  const folder = ALLOWED_FOLDERS.includes(requestedFolder) ? requestedFolder : "misc";

  if (!(file instanceof File)) {
    throw AppError.badRequest("A file field is required (multipart/form-data)");
  }

  const result = await uploadService.uploadImage({ file, folder });
  return apiCreated(result, "File uploaded");
});
