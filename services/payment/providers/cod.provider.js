import { PaymentProvider } from "@/services/payment/PaymentProvider";
import { generateId } from "@/lib/crypto";

/**
 * Cash-on-delivery: no external gateway involved. The order is marked
 * "pending" payment immediately and gets flipped to "paid" by an admin
 * (or courier) once cash is actually collected on delivery.
 */
export class CodProvider extends PaymentProvider {
  async charge({ order }) {
    return {
      status: "pending",
      providerReference: `cod_${order._id.toString()}_${generateId()}`,
      rawResponse: { method: "cash_on_delivery" },
    };
  }

  async handleWebhook() {
    // COD has no external webhook source.
    throw new Error("Cash on delivery does not support webhooks");
  }
}
