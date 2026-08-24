import { LoginHistory } from "@/models/LoginHistory";

export const loginHistoryRepository = {
  record({ user, ip, userAgent, success, reason }) {
    return LoginHistory.create({ user, ip, userAgent, success, reason: reason || null });
  },

  async listByUser({ userId, skip, limit }) {
    const filter = { user: userId };
    const [items, total] = await Promise.all([
      LoginHistory.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      LoginHistory.countDocuments(filter),
    ]);
    return { items, total };
  },

  async list({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      LoginHistory.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      LoginHistory.countDocuments(filter),
    ]);
    return { items, total };
  },
};
