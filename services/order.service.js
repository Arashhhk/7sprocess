import { AppError } from "@/lib/apiError";
import { orderRepository } from "@/repositories/order.repository";
import { cartRepository } from "@/repositories/cart.repository";
import { productRepository } from "@/repositories/product.repository";
import { makingItemRepository } from "@/repositories/makingItem.repository";
import { couponRepository } from "@/repositories/coupon.repository";
import { userRepository } from "@/repositories/user.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { cartService } from "@/services/cart.service";
import { paymentService } from "@/services/payment";
import { inventoryService } from "@/services/inventory.service";
import { notificationService } from "@/services/notification.service";
import { clubService } from "@/services/club.service";
import { generateOrderNumber } from "@/utils/generateOrderNumber";
import { ORDER_STATUS, PAYMENT_STATUS, NOTIFICATION_TYPE } from "@/config/constants";
import { logger } from "@/lib/logger";

async function createUniqueOrderNumber() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateOrderNumber();
    const exists = await orderRepository.findByOrderNumber(candidate);
    if (!exists) return candidate;
  }
  throw AppError.internal("Failed to generate a unique order number, please try again");
}

/**
 * Resolves the ingredient/inventory `use` mapping for every cart item,
 * both kinds:
 *  - "custom" (Making): each layer names a MakingItem (by name, same as
 *    the cart layer data) -- their `use` mappings are combined into one
 *    array for the item.
 *  - "product" (regular Menu items): the Product itself may carry its own
 *    `use` mapping (e.g. a Latte consuming Coffee + Milk) -- used as-is.
 *
 * `inventoryService.deductByUseIfEnabled` multiplies each entry by the
 * item's own `quantity` at deduction time, so a quantity-3 order of a
 * drink whose ingredients use {espresso: 1, milk: 2} correctly deducts
 * espresso: 3, milk: 6 -- exactly once, not once per layer traversal.
 *
 * One batched query per kind for the whole cart, not one query per item,
 * to avoid N+1 lookups.
 */
async function resolveUseByCartItem(cartItems) {
  const useByCartItemId = new Map();

  // ---- Making (custom) items: resolve via layer name -> MakingItem ----
  const allLayerNames = new Set();
  for (const item of cartItems) {
    if (item.kind === "custom" && Array.isArray(item.layers)) {
      for (const layer of item.layers) allLayerNames.add(layer.item);
    }
  }
  if (allLayerNames.size) {
    const makingItems = await makingItemRepository.findByNames([...allLayerNames]);
    const byName = new Map(makingItems.map((mi) => [mi.name, mi]));

    for (const item of cartItems) {
      if (item.kind !== "custom" || !Array.isArray(item.layers)) continue;
      const combined = [];
      for (const layer of item.layers) {
        const makingItem = byName.get(layer.item);
        if (makingItem?.use?.length) combined.push(...makingItem.use);
      }
      if (combined.length) useByCartItemId.set(item._id.toString(), combined);
    }
  }

  // ---- Regular Menu products: resolve via the Product's own `use` ----
  const productIds = cartItems.filter((item) => item.kind === "product" && item.product).map((item) => item.product);
  if (productIds.length) {
    const products = await productRepository.findByIds(productIds);
    const byId = new Map(products.map((p) => [p._id.toString(), p]));

    for (const item of cartItems) {
      if (item.kind !== "product" || !item.product) continue;
      const product = byId.get(item.product.toString());
      if (product?.use?.length) useByCartItemId.set(item._id.toString(), product.use);
    }
  }

  return useByCartItemId;
}

/** The actual checkout body, run only once the cart lock is held. */
async function runCheckout(userId, cart, { shippingAddress, couponCode, paymentProvider, notes, idempotencyKey }) {
  const settings = await settingsRepository.getSingleton();
    if (!cart.items.length) {
      throw AppError.badRequest("Your cart is empty");
    }

    // Re-validate stock right before purchase (it may have changed since
    // items were added to the cart).
    for (const item of cart.items) {
      if (item.kind === "product" && item.product) {
        const product = await productRepository.findById(item.product);
        if (!product || !product.isAvailable) {
          throw AppError.badRequest(`"${item.name}" is no longer available`);
        }
        if (product.stock > 0 && item.quantity > product.stock) {
          throw AppError.badRequest(`Only ${product.stock} unit(s) of "${item.name}" left in stock`);
        }
      }
    }

    // Apply/override coupon for this checkout if one was passed explicitly.
    if (couponCode && couponCode !== cart.couponCode) {
      cart.couponCode = couponCode;
      await cart.save();
    }

    const summary = await cartService.computeSummary(cart);
    if (summary.couponError) {
      throw AppError.badRequest(summary.couponError);
    }

    // Resolve each item's ingredient `use` mapping -- Making layers and
    // regular Products alike (see resolveUseByCartItem) before building
    // order items, so the mapping is captured on the Order itself and
    // never depends on MakingItem/Product data that could change later.
    const useByCartItemId = await resolveUseByCartItem(cart.items);

    const orderItems = cart.items.map((item) => ({
      product: item.product ?? null,
      name: item.name,
      image: item.image ?? null,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      layers: item.layers ?? undefined,
      use: useByCartItemId.get(item._id.toString()) ?? undefined,
      lineTotal: Math.round(item.unitPrice * item.quantity * 100) / 100,
    }));

    const orderNumber = await createUniqueOrderNumber();

    let order;
    try {
      order = await orderRepository.create({
        orderNumber,
        user: userId,
        items: orderItems,
        subtotal: summary.subtotal,
        discountAmount: summary.discountAmount,
        deliveryFee: summary.deliveryFee,
        taxAmount: summary.taxAmount,
        total: summary.total,
        couponCode: summary.couponCode,
        shippingAddress,
        paymentProvider,
        notes,
        idempotencyKey: idempotencyKey || undefined,
        statusHistory: [{ status: ORDER_STATUS.PENDING, at: new Date(), note: "Order created" }],
      });
    } catch (error) {
      // The database-level guarantee: if two requests somehow both got
      // this far with the same key, only one insert can win -- the loser
      // gets E11000 here and we return the winner's order instead of
      // erroring or creating a duplicate.
      if (error?.code === 11000 && error?.keyPattern?.idempotencyKey && idempotencyKey) {
        const winner = await orderRepository.findByIdempotencyKey(idempotencyKey);
        if (winner) {
          logger.warn("Duplicate checkout resolved via idempotency key race", { idempotencyKey });
          return winner;
        }
      }
      throw error;
    }

    if (summary.couponCode) {
      const coupon = await couponRepository.findByCode(summary.couponCode);
      if (coupon) await couponRepository.incrementUsage(coupon._id);
    }

    // Attempt payment through the configured provider.
    const user = await userRepository.findById(userId);
    let paymentResult;

    // If Demo Mode is enabled, skip payment and mark as paid immediately.
    // This is intended for testing/demonstration purposes only.
    if (settings.orderDemoMode) {
      paymentResult = {
        result: { status: "paid", providerReference: `demo-${order._id}` },
      };
      logger.info("Demo Mode: order placed without payment", { orderId: order._id.toString(), orderNumber });
    } else {
      try {
        paymentResult = await paymentService.charge({ order, user, providerName: paymentProvider });
      } catch (error) {
        logger.error("Payment charge failed during checkout", { orderId: order._id.toString(), error });
        await orderRepository.updatePaymentStatus(order._id, PAYMENT_STATUS.FAILED);
        await notificationService.notifyAdmins({
          type: NOTIFICATION_TYPE.SYSTEM,
          title: "Payment failed",
          message: `Payment failed for order ${orderNumber}.`,
          relatedId: order._id,
        });
        // Payment never succeeded, so inventory was never touched --
        // nothing to reverse. The order itself stays on record as a
        // failed attempt, same as before.
        throw AppError.badRequest("Payment could not be processed. Please try again.");
      }
    }

    const paidStatus = paymentResult.result.status === "paid" ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING;
    await orderRepository.updatePaymentStatus(order._id, paidStatus, {
      paymentReference: paymentResult.result.providerReference,
    });
    if (paidStatus === PAYMENT_STATUS.PAID) {
      await orderRepository.updateStatus(order._id, ORDER_STATUS.PAID, "Payment confirmed at checkout");
    }

    // Inventory is only ever decremented for a payment that actually
    // succeeded -- moved here (after payment confirmation) rather than
    // before, so a failed charge never leaves stock silently deducted for
    // an order nobody paid for.
    if (paidStatus === PAYMENT_STATUS.PAID) {
      // Deduct ingredients/materials from InventoryItem stock based on
      // each item's `use` array -- covers BOTH regular Menu products and
      // custom Making drinks (via the layer -> MakingItem resolution
      // above). This is the ONLY automatic stock deduction on checkout;
      // a Menu product's own `stock` field (Admin > Inventory > Menu Item
      // Stock) is a separate, manually-managed feature and is never
      // touched automatically here, so only real ingredients ever show
      // up as "deducted" -- never the sold Menu item itself. Never
      // blocks checkout if it fails.
      await inventoryService.deductByUseIfEnabled({
        orderItems,
        enabled: settings.inventoryManagementEnabled,
      });
    }

    await cartRepository.clearByUser(userId);
    if (!user.hasOrdered) {
      await userRepository.markHasOrdered(userId);
    }

    // A successful order is the ONLY normal way to become eligible for the
    // Club -- access is a fresh, temporary token, never a permanent
    // membership (see services/club.service.js#grantAccessForOrder).
    await clubService.grantAccessForOrder(userId, order._id);

    await notificationService.notifyUser(userId, {
      type: NOTIFICATION_TYPE.ORDER,
      title: "Order placed",
      message: `Your order ${orderNumber} has been placed successfully.`,
      relatedId: order._id,
    });

    await notificationService.notifyAdmins({
      type: NOTIFICATION_TYPE.ORDER,
      title: "New order",
      message: `New order ${orderNumber} — ${summary.total}.`,
      relatedId: order._id,
    });

    logger.info("Checkout completed", { orderId: order._id.toString(), orderNumber });

    return orderRepository.findById(order._id);
}

export const orderService = {
  /**
   * Converts the user's current cart into an Order: validates stock,
   * snapshots pricing, attempts payment through the configured provider,
   * decrements inventory ONLY once payment is actually confirmed, and
   * clears the cart on success.
   *
   * Idempotency: `idempotencyKey` (client-generated, stable across retries
   * of the same attempt) is the database-enforced guarantee against
   * duplicate orders -- a unique sparse index on Order.idempotencyKey
   * means MongoDB itself rejects a second insert with the same key, no
   * matter how the duplicate request arrived (double-click, network
   * retry, or genuinely concurrent requests). On top of that, a
   * cart-level claim (Cart.checkoutStatus) closes the one gap an
   * idempotency key alone can't cover: two different browser tabs
   * generate two different keys, but both would otherwise be free to read
   * and act on the same cart at the same time.
   */
  async checkout(userId, { shippingAddress, couponCode, paymentProvider, notes, idempotencyKey }) {
    // Fast path: a retry of an already-completed attempt just gets the
    // same result back, no work redone.
    if (idempotencyKey) {
      const existing = await orderRepository.findByIdempotencyKey(idempotencyKey);
      if (existing && existing.user?._id?.toString() === userId.toString()) {
        logger.info("Checkout replay via idempotency key", { orderId: existing._id.toString(), idempotencyKey });
        return existing;
      }
    }

    // Claim the cart for this attempt. A single atomic findOneAndUpdate --
    // if another request already holds the claim, this simply matches
    // nothing and we reject immediately rather than risk two requests
    // both building an order from the same cart.
    const claimed = await cartRepository.claimForCheckout(userId);
    if (!claimed) {
      throw AppError.conflict("A checkout is already in progress for this cart -- please wait a moment and try again.");
    }

    try {
      return await runCheckout(userId, claimed, { shippingAddress, couponCode, paymentProvider, notes, idempotencyKey });
    } finally {
      // Always release -- clearByUser (on success) already resets this,
      // so this is a harmless no-op in that case and the essential
      // safety net in every failure/exception case.
      await cartRepository.releaseCheckoutLock(userId);
    }
  },

  async getHistory(userId, { page, limit, skip, sort }) {
    const { items, total } = await orderRepository.listByUser({ userId, skip, limit, sort });
    return { items, total, page, limit };
  },

  async getByIdForUser(orderId, userId) {
    const order = await orderRepository.findByIdForUser(orderId, userId);
    if (!order) throw AppError.notFound("Order not found");
    return order;
  },

  async getById(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    return order;
  },

  async cancelByUser(orderId, userId) {
    const order = await orderRepository.findByIdForUser(orderId, userId);
    if (!order) throw AppError.notFound("Order not found");
    if (![ORDER_STATUS.PENDING, ORDER_STATUS.PAID].includes(order.status)) {
      throw AppError.badRequest(`Order cannot be cancelled once it is "${order.status}"`);
    }

    const settings = await settingsRepository.getSingleton();

    // Restock ingredients consumed by any custom Making drinks or Menu
    // products in this order (same `use`/`inventoryManagementEnabled`
    // gate as checkout -- this is the only automatic stock change on
    // checkout, so it's the only thing to reverse here too).
    await inventoryService.reverseByUseIfEnabled({
      orderItems: order.items,
      enabled: settings.inventoryManagementEnabled,
    });

    const updated = await orderRepository.updateStatus(
      orderId,
      ORDER_STATUS.CANCELLED,
      "Cancelled by customer"
    );

    // If this order granted the customer's current Club access, that
    // access is no longer earned -- revoke it (only if it's still THIS
    // order's access; a newer order's access is left untouched).
    await clubService.revokeAccessForOrder(userId, order._id);

    await notificationService.notifyUser(userId, {
      type: NOTIFICATION_TYPE.ORDER,
      title: "Order cancelled",
      message: `Your order ${order.orderNumber} has been cancelled.`,
      relatedId: order._id,
    });

    return updated;
  },

  // ---- Admin operations ----

  async adminList({ page, limit, skip, sort, status, paymentStatus, q, dateFrom, dateTo }) {
    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        // A bare date (from a <input type="date">) parses to midnight --
        // push it to the end of that day so "to" is inclusive.
        const to = new Date(dateTo);
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) to.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = to;
      }
    }

    if (q) {
      const orConditions = [
        { orderNumber: { $regex: q, $options: "i" } },
        { "shippingAddress.phone": { $regex: q, $options: "i" } },
      ];
      const matchingUsers = await userRepository.list({
        skip: 0,
        limit: 50,
        sort: { createdAt: -1 },
        filter: {
          $or: [
            { name: { $regex: q, $options: "i" } },
            { email: { $regex: q, $options: "i" } },
            { phone: { $regex: q, $options: "i" } },
          ],
        },
      });
      if (matchingUsers.items.length) {
        orConditions.push({ user: { $in: matchingUsers.items.map((u) => u._id) } });
      }
      filter.$or = orConditions;
    }

    const { items, total } = await orderRepository.list({ skip, limit, sort, filter });
    return { items, total, page, limit };
  },

  async updateStatus(orderId, status, note) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");

    const updated = await orderRepository.updateStatus(orderId, status, note);

    // Covers admin-initiated cancellation through this generic status
    // endpoint (not just the customer-facing cancelByUser flow) -- same
    // order-scoped revocation either way.
    if (status === ORDER_STATUS.CANCELLED) {
      await clubService.revokeAccessForOrder(order.user._id ?? order.user, order._id);
    }

    await notificationService.notifyUser(order.user._id ?? order.user, {
      type: NOTIFICATION_TYPE.ORDER,
      title: "Order status updated",
      message: `Your order ${order.orderNumber} is now "${status}".`,
      relatedId: order._id,
    });

    return updated;
  },

  async markPaymentPaid(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    await orderRepository.updatePaymentStatus(orderId, PAYMENT_STATUS.PAID);
    if (order.status === ORDER_STATUS.PENDING) {
      await orderRepository.updateStatus(orderId, ORDER_STATUS.PAID, "Marked paid by admin");
    }
    return orderRepository.findById(orderId);
  },

  /**
   * Refunds an order: only valid for orders that were actually paid. Marks
   * the payment (and order) as refunded, restocks any real products via the
   * same inventory ledger used everywhere else, and notifies the customer.
   */
  async refund(orderId, reason) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
      throw AppError.badRequest(`Only paid orders can be refunded (current payment status: "${order.paymentStatus}")`);
    }

    const settings = await settingsRepository.getSingleton();

    // Restock ingredients consumed by any custom Making drinks or Menu
    // products in this order (same `use`/`inventoryManagementEnabled`
    // gate as checkout -- this is the only automatic stock change on
    // checkout, so it's the only thing to reverse here too).
    await inventoryService.reverseByUseIfEnabled({
      orderItems: order.items,
      enabled: settings.inventoryManagementEnabled,
    });

    await orderRepository.updatePaymentStatus(orderId, PAYMENT_STATUS.REFUNDED);
    const updated = await orderRepository.updateStatus(
      orderId,
      ORDER_STATUS.CANCELLED,
      reason ? `Refunded: ${reason}` : "Refunded by admin"
    );

    // If this order granted the customer's current Club access, that
    // access is no longer earned -- revoke it (only if it's still THIS
    // order's access; a newer order's access is left untouched).
    await clubService.revokeAccessForOrder(order.user._id ?? order.user, order._id);

    await notificationService.notifyUser(order.user._id ?? order.user, {
      type: NOTIFICATION_TYPE.ORDER,
      title: "Order refunded",
      message: `Your order ${order.orderNumber} has been refunded.`,
      relatedId: order._id,
    });

    return updated;
  },

  /**
   * Delivered Recovery: undoes an accidental "Delivered" click. The order
   * is NEVER deleted -- this is just another status transition (same
   * `updateStatus`/`statusHistory` mechanism as everything else), putting
   * it back into the active Order Screen queue as READY (staff still hands it
   * over again) rather than losing the fact it was briefly marked
   * delivered. All original order data (items, pricing, address, etc.) is
   * untouched throughout.
   */
  async restoreDelivered(orderId, admin) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw AppError.notFound("Order not found");
    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw AppError.badRequest(`Only delivered orders can be restored (current status: "${order.status}")`);
    }

    const updated = await orderRepository.updateStatus(
      orderId,
      ORDER_STATUS.READY,
      `Restored from Delivered by admin ${admin?.name || admin?.email || admin?._id}`
    );

    logger.info("Order restored from Delivered", { orderId: orderId.toString(), adminId: admin?._id?.toString() });
    return updated;
  },
};
