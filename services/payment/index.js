import { AppError } from "@/lib/apiError";
import { paymentRepository } from "@/repositories/payment.repository";
import { orderRepository } from "@/repositories/order.repository";
import { logger } from "@/lib/logger";
import { PAYMENT_STATUS } from "@/config/constants";
import { CodProvider } from "@/services/payment/providers/cod.provider";
import { StripeProvider } from "@/services/payment/providers/stripe.provider";

const providers = {
  cod: new CodProvider(),
  stripe: new StripeProvider(),
};

function resolveProvider(providerName) {
  const provider = providers[providerName];
  if (!provider) {
    throw AppError.badRequest(`Unsupported payment provider: ${providerName}`);
  }
  return provider;
}

export const paymentService = {
  /**
   * Charges an order through whichever provider it was placed with, records
   * a Payment document, and returns the outcome so the caller (checkout
   * flow) can update the order's paymentStatus accordingly.
   */
  async charge({ order, user, providerName }) {
    const provider = resolveProvider(providerName);
    const result = await provider.charge({ order, user });

    const payment = await paymentRepository.create({
      order: order._id,
      user: user._id,
      provider: providerName,
      amount: order.total,
      currency: "USD",
      status: result.status === "paid" ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
      providerReference: result.providerReference,
      rawResponse: result.rawResponse ?? null,
    });

    logger.info("Payment charge attempted", {
      orderId: order._id.toString(),
      provider: providerName,
      status: result.status,
    });

    return { payment, result };
  },

  /**
   * Handles an inbound webhook from a given provider, updates the matching
   * Payment + Order records. Providers that don't support webhooks (e.g.
   * COD) will never have this called for them by design (no webhook route
   * is registered for them).
   */
  async handleWebhook({ providerName, rawBody, headers }) {
    const provider = resolveProvider(providerName);
    const { providerReference, status, rawResponse } = await provider.handleWebhook({
      rawBody,
      headers,
    });

    const payment = await paymentRepository.findByProviderReference(providerReference);
    if (!payment) {
      logger.warn("Webhook received for unknown payment reference", { providerReference });
      return null;
    }

    const paymentStatus =
      status === "paid"
        ? PAYMENT_STATUS.PAID
        : status === "refunded"
          ? PAYMENT_STATUS.REFUNDED
          : status === "failed"
            ? PAYMENT_STATUS.FAILED
            : PAYMENT_STATUS.PENDING;

    await paymentRepository.updateStatus(payment._id, paymentStatus, { rawResponse });

    const order = await orderRepository.findById(payment.order);
    if (order) {
      await orderRepository.updatePaymentStatus(order._id, paymentStatus, {
        paymentReference: providerReference,
      });
      if (paymentStatus === PAYMENT_STATUS.PAID && order.status === "pending") {
        await orderRepository.updateStatus(order._id, "paid", "Payment confirmed via webhook");
      }
    }

    return { payment, order };
  },
};
