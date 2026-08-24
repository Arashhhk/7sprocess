import mongoose from "mongoose";
import { ROLES } from "@/config/constants";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: "Home" },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    postalCode: { type: String, trim: true },
    phone: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true, timestamps: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    // Required at registration (no OTP/SMS verification -- see
    // validators/auth.validator.js#registerSchema). Kept non-required at
    // the schema level (not `required: true`) so existing accounts created
    // before this requirement was added don't fail validation on
    // unrelated partial updates; new accounts always have one.
    phone: { type: String, trim: true },
    avatar: { type: String, default: null },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER, index: true },
    addresses: { type: [addressSchema], default: [] },
    isActive: { type: Boolean, default: true },
    // Fine-grained account status for admin moderation, independent of
    // isActive (which remains the fast auth-gate check).
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "banned"],
      default: "active",
      index: true,
    },
    suspendedUntil: { type: Date, default: null },
    statusReason: { type: String, default: "" },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    hasOrdered: { type: Boolean, default: false }, // gates Club creation eligibility
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.models.User || mongoose.model("User", userSchema);
