import mongoose from "mongoose";

const loginHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
    success: { type: Boolean, required: true, default: true },
    reason: { type: String, default: null }, // set when success is false (e.g. "invalid_password")
  },
  { timestamps: true }
);

loginHistorySchema.index({ user: 1, createdAt: -1 });
// Keep 180 days of history automatically.
loginHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

export const LoginHistory =
  mongoose.models.LoginHistory || mongoose.model("LoginHistory", loginHistorySchema);
