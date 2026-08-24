import { AppError } from "@/lib/apiError";
import { cartRepository } from "@/repositories/cart.repository";
import { productRepository } from "@/repositories/product.repository";
import { couponRepository } from "@/repositories/coupon.repository";
import { settingsRepository } from "@/repositories/settings.repository";

function lineTotal(item) {
  return item.unitPrice * item.quantity;
}

/**
 * Computes subtotal / discount / delivery fee / tax / total for a cart,
 * applying its attached coupon (if any) and the store's current settings.
 */
async function computeSummary(cart) {
  const subtotal = cart.items.reduce((sum, item) => sum + lineTotal(item), 0);
  const settings = await settingsRepository.getSingleton();

  let discountAmount = 0;
  let couponError = null;

  if (cart.couponCode) {
    const coupon = await couponRepository.findByCode(cart.couponCode);
    if (!coupon) {
      couponError = "Coupon no longer exists";
    } else {
      const validity = coupon.isValidForUse(subtotal);
      if (!validity.valid) {
        couponError = validity.reason;
      } else {
        discountAmount = coupon.calculateDiscount(subtotal);
      }
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryFee =
    settings.freeDeliveryThreshold !== null && afterDiscount >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryFee;
  const taxAmount = Math.round(((afterDiscount * settings.taxRate) / 100) * 100) / 100;
  const total = Math.round((afterDiscount + deliveryFee + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    deliveryFee,
    taxAmount,
    total,
    couponCode: cart.couponCode || null,
    couponError,
  };
}

export const cartService = {
  async getCart(userId) {
    const cart = await cartRepository.getOrCreate(userId);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  async addItem(userId, payload) {
    const cart = await cartRepository.getOrCreate(userId);

    if (payload.kind === "product") {
      const product = await productRepository.findById(payload.productId);
      if (!product) throw AppError.notFound("Product not found");
      if (!product.isAvailable) throw AppError.badRequest("This product is currently unavailable");
      if (product.stock > 0 && payload.quantity > product.stock) {
        throw AppError.badRequest(`Only ${product.stock} unit(s) left in stock`);
      }

      const existing = cart.items.find(
        (item) => item.kind === "product" && item.product?.toString() === payload.productId
      );

      if (existing) {
        existing.quantity += payload.quantity;
      } else {
        cart.items.push({
          kind: "product",
          product: product._id,
          name: product.name,
          image: product.images?.[0] ?? null,
          unitPrice: product.price,
          quantity: payload.quantity,
        });
      }
    } else {
      // Custom-built drinks are always distinct line items (mirrors the
      // frontend's `custom-drink-${Date.now()}` uniqueness behavior).
      const totalPrice = payload.layers.reduce((sum, l) => sum + l.price, 0);
      const layersSummary = [...payload.layers]
        .sort((a, b) => a.layer - b.layer)
        .map((l) => `L${l.layer}: ${l.item}`)
        .join(" | ");

      cart.items.push({
        kind: "custom",
        product: null,
        name: payload.name || `Custom Drink - ${layersSummary}`,
        image: null,
        unitPrice: totalPrice,
        quantity: payload.quantity,
        layers: payload.layers,
      });
    }

    await cartRepository.save(cart);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  async updateItemQuantity(userId, itemId, quantity) {
    const cart = await cartRepository.getOrCreate(userId);
    const item = cart.items.id(itemId);
    if (!item) throw AppError.notFound("Cart item not found");

    if (item.kind === "product" && item.product) {
      const product = await productRepository.findById(item.product);
      if (product && product.stock > 0 && quantity > product.stock) {
        throw AppError.badRequest(`Only ${product.stock} unit(s) left in stock`);
      }
    }

    item.quantity = quantity;
    await cartRepository.save(cart);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  async removeItem(userId, itemId) {
    const cart = await cartRepository.getOrCreate(userId);
    const item = cart.items.id(itemId);
    if (!item) throw AppError.notFound("Cart item not found");

    item.deleteOne();
    await cartRepository.save(cart);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  async clear(userId) {
    return cartRepository.clearByUser(userId);
  },

  async applyCoupon(userId, code) {
    const cart = await cartRepository.getOrCreate(userId);
    const coupon = await couponRepository.findByCode(code);
    if (!coupon) throw AppError.notFound("Coupon not found");

    const subtotal = cart.items.reduce((sum, item) => sum + lineTotal(item), 0);
    const validity = coupon.isValidForUse(subtotal);
    if (!validity.valid) {
      throw AppError.badRequest(validity.reason);
    }

    cart.couponCode = coupon.code;
    await cartRepository.save(cart);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  async removeCoupon(userId) {
    const cart = await cartRepository.getOrCreate(userId);
    cart.couponCode = null;
    await cartRepository.save(cart);
    const summary = await computeSummary(cart);
    return { cart, summary };
  },

  // Exposed for the checkout service so totals are computed identically.
  computeSummary,
};
