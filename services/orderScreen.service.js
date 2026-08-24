import { AppError } from "@/lib/apiError";
import { settingsRepository } from "@/repositories/settings.repository";
import { orderRepository } from "@/repositories/order.repository";
import { hashPassword, comparePassword } from "@/lib/password";
import { signOrderScreenSession } from "@/lib/orderScreenAuth";
import { notificationService } from "@/services/notification.service";
import { ORDER_STATUS, ORDER_SCREEN_ACTIVE_STATUSES, NOTIFICATION_TYPE } from "@/config/constants";
import { logger } from "@/lib/logger";

export const orderScreenService = {
  /** Verifies the shared Order Screen password and issues a session token. */
  async login(password) {
    const settings = await settingsRepository.getSingletonWithOrderScreenHash();
    if (!settings.orderScreenPasswordHash) {
      throw AppError.badRequest("No Order Screen password has been set yet -- ask an Admin to set one in Settings");
    }
    const isMatch = await comparePassword(password, settings.orderScreenPasswordHash);
    if (!isMatch) {
      throw AppError.unauthorized("Incorrect Order Screen password");
    }
    return signOrderScreenSession(settings.orderScreenPasswordUpdatedAt);
  },

  /** The live queue: every order that's paid/being made/ready for pickup, oldest first. */
  async getQueue() {
    const [{ items }, settings] = await Promise.all([
      orderRepository.list({
        skip: 0,
        limit: 100,
        sort: { createdAt: 1 },
        filter: { status: { $in: ORDER_SCREEN_ACTIVE_STATUSES } },
      }),
      settingsRepository.getSingleton(),
    ]);
    return { items, storeName: settings.storeName, currency: settings.currency, mode: settings.orderScreenMode };
  },

  /**
   * Staff marks an order ready: stays in the queue (now shown as "ready
   * for pickup") and fires a distinct, hard-to-miss notification to the
   * customer -- NOT the generic "order status updated" notification used
   * elsewhere, so the frontend can render the elevated alert instead of a
   * routine toast.
   */
  async markReady(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    if (order.status === ORDER_STATUS.DELIVERED || order.status === ORDER_STATUS.CANCELLED) {
      throw AppError.conflict(`Cannot mark a ${order.status} order as ready`);
    }

    const updated = await orderRepository.updateStatus(orderId, ORDER_STATUS.READY, "Marked ready on the Order Screen");

    await notificationService.notifyUser(order.user._id ?? order.user, {
      type: NOTIFICATION_TYPE.ORDER_READY,
      title: "Your order is ready!",
      message: `Order ${order.orderNumber} is ready for pickup.`,
      relatedId: order._id,
    });

    logger.info("Order marked ready", { orderId: orderId.toString() });
    return updated;
  },

  /**
   * Staff marks an order delivered once the customer has actually picked
   * it up -- this is what finally removes it from the live queue. Uses the
   * exact same status transition (and therefore the exact same Restore
   * flow, Section 10) as an admin-driven "Mark Delivered".
   */
  async markDelivered(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    if (order.status === ORDER_STATUS.DELIVERED) {
      throw AppError.conflict("Order is already marked delivered");
    }

    const updated = await orderRepository.updateStatus(orderId, ORDER_STATUS.DELIVERED, "Marked delivered on the Order Screen");
    logger.info("Order marked delivered", { orderId: orderId.toString() });
    return updated;
  },

  // ---- Admin operations ----

  async setPassword(newPassword) {
    const hash = await hashPassword(newPassword);
    await settingsRepository.update({ orderScreenPasswordHash: hash, orderScreenPasswordUpdatedAt: new Date() });
  },

  async setMode(mode) {
    return settingsRepository.update({ orderScreenMode: mode });
  },
};
