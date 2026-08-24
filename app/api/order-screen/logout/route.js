import { withErrorHandler } from "@/lib/errorHandler";
import { clearOrderScreenSessionCookie } from "@/lib/orderScreenAuth";
import { apiSuccess } from "@/lib/apiResponse";

export const POST = withErrorHandler(async () => {
  const response = apiSuccess(null, "Order Screen locked");
  return clearOrderScreenSessionCookie(response);
});
