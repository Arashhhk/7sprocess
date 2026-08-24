import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAuth } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { addAddressSchema } from "@/validators/auth.validator";
import { authService } from "@/services/auth.service";
import { apiCreated } from "@/lib/apiResponse";

export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await requireAuth(request);
  const data = await validateBody(request, addAddressSchema);

  const updated = await authService.addAddress(user._id, data);
  return apiCreated(updated, "Address added");
});
