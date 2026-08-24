import mongoose from "mongoose";
import { COUPON_TYPE } from "@/config/constants";

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    type: { type: String, enum: Object.values(COUPON_TYPE), required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, default: null }, // caps a percentage discount
    usageLimit: { type: Number, default: null }, // null = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    perUserLimit: { type: Number, default: 1 },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

couponSchema.methods.isValidForUse = function isValidForUse(orderAmount) {
  if (!this.isActive) return { valid: false, reason: "Coupon is not active" };
  if (this.expiresAt && this.expiresAt < new Date()) {
    return { valid: false, reason: "Coupon has expired" };
  }
  if (this.usageLimit !== null && this.usedCount >= this.usageLimit) {
    return { valid: false, reason: "Coupon usage limit reached" };
  }
  if (orderAmount < this.minOrderAmount) {
    return { valid: false, reason: `Minimum order amount is ${this.minOrderAmount}` };
  }
  return { valid: true };
};

couponSchema.methods.calculateDiscount = function calculateDiscount(orderAmount) {
  let discount =
    this.type === COUPON_TYPE.PERCENTAGE ? (orderAmount * this.value) / 100 : this.value;
  if (this.maxDiscountAmount !== null) {
    discount = Math.min(discount, this.maxDiscountAmount);
  }
  return Math.min(discount, orderAmount);
};

export const Coupon = mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);
