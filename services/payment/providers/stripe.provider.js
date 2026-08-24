import Stripe from "stripe";
import { env } from "@/config/env";
import { AppError } from "@/lib/apiError";
import { PaymentProvider } from "@/services/payment/PaymentProvider";

let stripeClient = null;
function getClient() {
  if (!env.STRIPE_SECRET_KEY) {
    throw AppError.internal("Stripe is not configured (missing STRIPE_SECRET_KEY)");
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" });
  }
  return stripeClient;
}

export class StripeProvider extends PaymentProvider {
  async charge({ order, user }) {
    const stripe = getClient();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.total * 100), // Stripe expects the smallest currency unit
      currency: "usd",
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        userId: user._id.toString(),
      },
      receipt_email: user.email,
    });

    return {
      status: paymentIntent.status === "succeeded" ? "paid" : "pending",
      providerReference: paymentIntent.id,
      redirectUrl: null,
      rawResponse: {
        clientSecret: paymentIntent.client_secret,
        status: paymentIntent.status,
      },
    };
  }

  async handleWebhook({ rawBody, headers }) {
    const stripe = getClient();
    const signature = headers.get("stripe-signature");

    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw AppError.internal("Stripe webhook secret is not configured");
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
      throw AppError.badRequest(`Invalid Stripe webhook signature: ${error.message}`);
    }

    const intent = event.data.object;

    switch (event.type) {
      case "payment_intent.succeeded":
        return { providerReference: intent.id, status: "paid", rawResponse: event };
      case "payment_intent.payment_failed":
        return { providerReference: intent.id, status: "failed", rawResponse: event };
      case "charge.refunded":
        return { providerReference: intent.id, status: "refunded", rawResponse: event };
      default:
        return { providerReference: intent?.id ?? null, status: "pending", rawResponse: event };
    }
  }
}
