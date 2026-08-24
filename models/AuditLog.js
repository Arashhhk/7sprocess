import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    // The logged-in admin/user who performed the action. Optional: Order Screen
    // actions (order ready/delivered) are done via a shared password with
    // no individual login, so there's no User to reference for those --
    // `actorLabel` describes the actor in that case instead.
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorLabel: { type: String, default: null }, // e.g. "Order Screen"
    action: { type: String, required: true, index: true }, // e.g. "order.status.update"
    targetType: { type: String, required: true }, // e.g. "Order", "User", "Product"
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: null },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { timestamps: true }
);

auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
