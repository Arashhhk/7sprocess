import { AuditLog } from "@/models/AuditLog";

export const auditLogRepository = {
  create(data) {
    return AuditLog.create(data);
  },

  async list({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("admin", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      AuditLog.countDocuments(filter),
    ]);
    return { items, total };
  },

  async listByAdmin({ adminId, skip, limit }) {
    return this.list({ skip, limit, filter: { admin: adminId } });
  },

  countAll() {
    return AuditLog.countDocuments({});
  },

  countSince(date) {
    return AuditLog.countDocuments({ createdAt: { $gte: date } });
  },
};
