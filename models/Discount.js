import mongoose from "mongoose";
import { DISCOUNT_TYPE } from "@/config/constants";

const discountSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: Object.values(DISCOUNT_TYPE), required: true },
    value: { type: Number, required: true, min: 0 },
    scope: { type: String, enum: ["product", "category"], required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

discountSchema.index({ product: 1, isActive: 1 });
discountSchema.index({ category: 1, isActive: 1 });

discountSchema.methods.isCurrentlyActive = function isCurrentlyActive() {
  const now = new Date();
  return this.isActive && this.startsAt <= now && this.endsAt >= now;
};

discountSchema.methods.applyTo = function applyTo(price) {
  const discounted =
    this.type === DISCOUNT_TYPE.PERCENTAGE ? price - (price * this.value) / 100 : price - this.value;
  return Math.max(0, Math.round(discounted * 100) / 100);
};

export const Discount = mongoose.models.Discount || mongoose.model("Discount", discountSchema);
