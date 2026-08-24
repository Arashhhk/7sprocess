import mongoose from "mongoose";
import { PAYMENT_STATUS, PAYMENT_PROVIDERS } from "@/config/constants";

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: { type: String, enum: Object.values(PAYMENT_PROVIDERS), required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
      index: true,
    },
    providerReference: { type: String, default: null, index: true },
    rawResponse: { type: mongoose.Schema.Types.Mixed, default: null },
    failureReason: { type: String, default: null },
  },
  { timestamps: true }
);

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
