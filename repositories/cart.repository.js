import { Cart } from "@/models/Cart";

export const cartRepository = {
  findByUser(userId) {
    return Cart.findOne({ user: userId }).populate("items.product", "name price images isAvailable stock").exec();
  },

  async getOrCreate(userId) {
    let cart = await Cart.findOne({ user: userId }).exec();
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }
    return cart;
  },

  save(cart) {
    return cart.save();
  },

  /**
   * Atomically claims this cart for a checkout attempt: succeeds (returns
   * the cart) only if no OTHER request currently holds the claim. This is
   * a single findOneAndUpdate -- there is no "check, then act" gap for a
   * concurrent request to slip through, unlike a separate read-then-write.
   *
   * Upserts so a user who has never had a Cart document created yet (an
   * edge case, since normally adding an item creates one first) still
   * gets a real claim instead of a false "already in progress" -- and if
   * a genuinely concurrent claim already holds the lock, the upsert
   * collides with the cart's own unique `user` index (E11000), which we
   * treat exactly like "claim failed" (return null).
   */
  async claimForCheckout(userId) {
    try {
      return await Cart.findOneAndUpdate(
        { user: userId, checkoutStatus: "idle" },
        { $set: { checkoutStatus: "in_progress" }, $setOnInsert: { user: userId, items: [] } },
        { new: true, upsert: true }
      ).exec();
    } catch (error) {
      if (error?.code === 11000) return null; // another request holds the claim
      throw error;
    }
  },

  /** Always call in a finally block after claimForCheckout, win or lose. */
  releaseCheckoutLock(userId) {
    return Cart.findOneAndUpdate({ user: userId }, { $set: { checkoutStatus: "idle" } }).exec();
  },

  clearByUser(userId) {
    return Cart.findOneAndUpdate(
      { user: userId },
      { items: [], couponCode: null, checkoutStatus: "idle" },
      { new: true }
    ).exec();
  },
};
