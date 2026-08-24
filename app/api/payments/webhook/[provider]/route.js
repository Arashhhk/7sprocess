import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { AppError } from "@/lib/apiError";
import { paymentService } from "@/services/payment";
import { apiSuccess } from "@/lib/apiResponse";

const SUPPORTED_WEBHOOK_PROVIDERS = ["stripe"];

export const POST = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const { provider } = await params;

  if (!SUPPORTED_WEBHOOK_PROVIDERS.includes(provider)) {
    throw AppError.badRequest(`Provider "${provider}" does not support webhooks`);
  }

  // Signature verification (done inside the provider) needs the raw,
  // unparsed body — never JSON.parse it before this point.
  const rawBody = await request.text();

  const result = await paymentService.handleWebhook({
    providerName: provider,
    rawBody,
    headers: request.headers,
  });

  return apiSuccess({ received: true, processed: Boolean(result) }, "Webhook processed");
});
