import { AppError } from "@/lib/apiError";
import { notificationRepository } from "@/repositories/notification.repository";
import { userRepository } from "@/repositories/user.repository";
import { ROLES } from "@/config/constants";

export const notificationService = {
  async notifyUser(userId, { type, title, message, relatedId = null }) {
    return notificationRepository.create({ user: userId, type, title, message, relatedId });
  },

  async notifyUsers(userIds, { type, title, message, relatedId = null }) {
    if (!userIds.length) return;
    const docs = userIds.map((userId) => ({ user: userId, type, title, message, relatedId }));
    return notificationRepository.createMany(docs);
  },

  /**
   * Broadcasts a system-style notification to every admin account — used
   * for new orders, low/out-of-stock alerts, payment failures, and Club
   * reports. Reuses the exact same Notification model/routes admins already
   * see in their own notification feed; no separate "admin notification"
   * system was introduced.
   */
  async notifyAdmins({ type, title, message, relatedId = null }) {
    const { items: admins } = await userRepository.list({
      skip: 0,
      limit: 1000,
      sort: { createdAt: 1 },
      filter: { role: ROLES.ADMIN },
    });
    if (!admins.length) return;
    return this.notifyUsers(
      admins.map((a) => a._id),
      { type, title, message, relatedId }
    );
  },

  async list({ userId, page, limit, skip, unreadOnly }) {
    const { items, total, unreadCount } = await notificationRepository.listByUser({
      userId,
      skip,
      limit,
      unreadOnly,
    });
    return { items, total, unreadCount, page, limit };
  },

  async markAsRead(notificationId, userId) {
    const notification = await notificationRepository.markAsRead(notificationId, userId);
    if (!notification) throw AppError.notFound("Notification not found");
    return notification;
  },

  async markAllAsRead(userId) {
    await notificationRepository.markAllAsRead(userId);
  },
};
