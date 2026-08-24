import mongoose from "mongoose";
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_PROVIDERS } from "@/config/constants";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    name: { type: String, required: true },
    image: { type: String, default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    layers: { type: mongoose.Schema.Types.Mixed, default: undefined },
    // Combined ingredient/inventory mapping for this line item, resolved
    // at checkout time from the item's layers (Making) -- see
    // services/order.service.js#resolveMakingUseByCartItem. Same shape
    // inventoryService.deductByUseIfEnabled/reverseByUseIfEnabled expect:
    // an array of single-key { productName: amountPerUnit } objects.
    // Stored on the order (not re-derived later) so cancel/refund always
    // restocks exactly what was actually deducted, even if the source
    // MakingItem's mapping changes afterward.
    use: { type: mongoose.Schema.Types.Mixed, default: undefined },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home" },
    line1: { type: String, required: true },
    line2: { type: String, default: "" },
    city: { type: String, required: true },
    postalCode: { type: String, default: "" },
    phone: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: null },
    shippingAddress: { type: shippingAddressSchema, required: true },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
      index: true,
    },
    paymentProvider: {
      type: String,
      enum: Object.values(PAYMENT_PROVIDERS),
      default: PAYMENT_PROVIDERS.COD,
    },
    paymentReference: { type: String, default: null },
    notes: { type: String, default: "" },
    // Client-generated key for one checkout attempt. Sparse+unique so a
    // duplicate submission (double-click, network retry, same request
    // sent twice) can never create two Orders -- see
    // services/order.service.js#checkout(). Sparse because not every
    // order-creation path uses one (e.g. admin demo orders), and multiple
    // `null` values must NOT collide against the unique constraint.
    idempotencyKey: { type: String, default: null },
    statusHistory: {
      type: [
        new mongoose.Schema(
          { status: String, at: { type: Date, default: Date.now }, note: String },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
// The actual duplicate-order guarantee: MongoDB enforces this atomically,
// so two concurrent inserts with the same key can never both succeed --
// one throws E11000, which order.service.js#checkout() catches and
// resolves by returning the already-created order instead.
orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
