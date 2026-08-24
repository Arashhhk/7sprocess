import mongoose from "mongoose";

const cartLayerSchema = new mongoose.Schema(
  {
    layer: { type: Number, required: true },
    item: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const cartItemSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["product", "custom"], required: true, default: "product" },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    name: { type: String, required: true },
    image: { type: String, default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    layers: { type: [cartLayerSchema], default: undefined },
  },
  { timestamps: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    items: { type: [cartItemSchema], default: [] },
    couponCode: { type: String, default: null },
    // Atomic claim flag: order.service.js#checkout() flips this to
    // "in_progress" via a single findOneAndUpdate BEFORE reading cart
    // items, so a second concurrent checkout attempt (e.g. two open
    // browser tabs) for the SAME cart can never both proceed -- the
    // second one's claim attempt simply finds no matching "idle" document
    // and is rejected. Always reset back to "idle" in a finally block
    // (and implicitly on clearByUser), so a crashed/failed attempt never
    // permanently locks a customer out of checking out again.
    checkoutStatus: { type: String, enum: ["idle", "in_progress"], default: "idle" },
  },
  { timestamps: true }
);

export const Cart = mongoose.models.Cart || mongoose.model("Cart", cartSchema);
