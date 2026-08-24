import { Notification } from "@/models/Notification";

export const notificationRepository = {
  create(data) {
    return Notification.create(data);
  },

  createMany(items) {
    return Notification.insertMany(items);
  },

  async listByUser({ userId, skip, limit, unreadOnly = false }) {
    const filter = { user: userId };
    if (unreadOnly) filter.isRead = false;
    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ user: userId, isRead: false }),
    ]);
    return { items, total, unreadCount };
  },

  markAsRead(id, userId) {
    return Notification.findOneAndUpdate(
      { _id: id, user: userId },
      { isRead: true },
      { new: true }
    ).exec();
  },

  markAllAsRead(userId) {
    return Notification.updateMany({ user: userId, isRead: false }, { isRead: true }).exec();
  },
};
