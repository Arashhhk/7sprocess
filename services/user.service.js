import { AppError } from "@/lib/apiError";
import { userRepository } from "@/repositories/user.repository";
import { refreshTokenRepository } from "@/repositories/refreshToken.repository";
import { orderRepository } from "@/repositories/order.repository";
import { favoriteRepository } from "@/repositories/favorite.repository";
import { loginHistoryRepository } from "@/repositories/loginHistory.repository";
import { Order } from "@/models/Order";
import { ClubAccess } from "@/models/Club";
import { ClubRequest } from "@/models/ClubRequest";
import { PAYMENT_STATUS } from "@/config/constants";

export const userService = {
  async list({ page, limit, skip, sort, role, q, accountStatus }) {
    const filter = { isDeleted: { $ne: true } };
    if (role) filter.role = role;
    if (accountStatus) filter.accountStatus = accountStatus;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ];
    }
    const { items, total } = await userRepository.list({ skip, limit, sort, filter });
    return { items, total, page, limit };
  },

  async getById(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    const orderCount = await orderRepository.countOrdersByUser(userId);
    return { user, orderCount };
  },

  /**
   * Full customer profile for the Admin Panel: order + spending history,
   * favorite products, current Club access status, and their Club
   * chat-request history (sent/received, accepted/rejected breakdown) —
   * all computed from real, existing data (no fabricated fields).
   */
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    const [orders, favorites, spendingAgg, sentRequestCounts, receivedRequestCounts, clubAccess, loginHistory] =
      await Promise.all([
        orderRepository.listByUser({ userId, skip: 0, limit: 20, sort: { createdAt: -1 } }),
        favoriteRepository.listByUser({ userId, skip: 0, limit: 20 }),
        Order.aggregate([
          { $match: { user: user._id, paymentStatus: PAYMENT_STATUS.PAID } },
          { $group: { _id: null, totalSpent: { $sum: "$total" }, orderCount: { $sum: 1 } } },
        ]),
        ClubRequest.aggregate([
          { $match: { fromUser: user._id } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        ClubRequest.aggregate([
          { $match: { toUser: user._id } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        ClubAccess.findOne({ user: user._id }),
        loginHistoryRepository.listByUser({ userId, skip: 0, limit: 10 }),
      ]);

    const breakdown = (counts) =>
      counts.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), { pending: 0, accepted: 0, rejected: 0 });
    const sent = breakdown(sentRequestCounts);
    const received = breakdown(receivedRequestCounts);

    return {
      user,
      orders: { items: orders.items, total: orders.total },
      totalSpent: spendingAgg[0]?.totalSpent ?? 0,
      paidOrderCount: spendingAgg[0]?.orderCount ?? 0,
      favorites: favorites.items,
      clubStats: {
        hasActiveAccess: Boolean(clubAccess && clubAccess.expiresAt > new Date()),
        accessSource: clubAccess?.source ?? null,
        accessExpiresAt: clubAccess?.expiresAt ?? null,
        requestsSent: sent,
        requestsReceived: received,
      },
      recentLogins: loginHistory.items,
    };
  },

  async setRole(userId, role) {
    const user = await userRepository.setRole(userId, role);
    if (!user) throw AppError.notFound("User not found");
    return user;
  },

  async setActive(userId, isActive) {
    const user = await userRepository.setActive(userId, isActive);
    if (!user) throw AppError.notFound("User not found");
    if (!isActive) {
      await refreshTokenRepository.revokeAllForUser(userId);
    }
    return user;
  },

  async suspend(userId, { reason, until }) {
    const user = await userRepository.updateById(userId, {
      accountStatus: "suspended",
      statusReason: reason || "",
      suspendedUntil: until || null,
    });
    if (!user) throw AppError.notFound("User not found");
    await refreshTokenRepository.revokeAllForUser(userId);
    return user;
  },

  async ban(userId, { reason }) {
    const user = await userRepository.updateById(userId, {
      accountStatus: "banned",
      statusReason: reason || "",
      suspendedUntil: null,
    });
    if (!user) throw AppError.notFound("User not found");
    await refreshTokenRepository.revokeAllForUser(userId);
    return user;
  },

  async reactivate(userId) {
    const user = await userRepository.updateById(userId, {
      accountStatus: "active",
      statusReason: "",
      suspendedUntil: null,
    });
    if (!user) throw AppError.notFound("User not found");
    return user;
  },

  /**
   * Soft delete: the account is anonymized and blocked from logging in, but
   * the row (and its order history, for accounting/audit purposes) is kept
   * rather than hard-deleted, which would orphan Order/Payment references.
   */
  async softDelete(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    const anonymizedEmail = `deleted-${userId}@deleted.local`;
    const updated = await userRepository.updateById(userId, {
      isDeleted: true,
      deletedAt: new Date(),
      isActive: false,
      email: anonymizedEmail,
      name: "Deleted user",
      phone: "",
      avatar: null,
    });
    await refreshTokenRepository.revokeAllForUser(userId);
    return updated;
  },
};
