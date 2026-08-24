/**
 * Abstract contract every payment gateway integration must implement.
 * The rest of the application (order/checkout business logic) only ever
 * talks to this interface via paymentService — never to a concrete
 * provider directly — so adding a new gateway (PayPal, Razorpay, a local
 * bank gateway, etc.) never requires touching checkout/order code.
 */
export class PaymentProvider {
  /**
   * Initiates a payment for an order.
   * @param {{ order: import("mongoose").Document, user: import("mongoose").Document }} params
   * @returns {Promise<{ status: "paid"|"pending"|"failed", providerReference: string|null, redirectUrl?: string, rawResponse?: unknown }>}
   */
  // eslint-disable-next-line no-unused-vars
  async charge({ order, user }) {
    throw new Error("charge() must be implemented by a concrete PaymentProvider");
  }

  /**
   * Verifies and parses an inbound webhook/callback from the provider.
   * @param {{ rawBody: string, headers: Headers }} params
   * @returns {Promise<{ providerReference: string, status: "paid"|"failed"|"refunded", rawResponse: unknown }>}
   */
  // eslint-disable-next-line no-unused-vars
  async handleWebhook({ rawBody, headers }) {
    throw new Error("handleWebhook() must be implemented by a concrete PaymentProvider");
  }
}
