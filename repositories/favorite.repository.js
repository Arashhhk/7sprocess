import { Favorite } from "@/models/Favorite";

export const favoriteRepository = {
  create(userId, productId) {
    return Favorite.create({ user: userId, product: productId });
  },

  delete(userId, productId) {
    return Favorite.findOneAndDelete({ user: userId, product: productId }).exec();
  },

  exists(userId, productId) {
    return Favorite.exists({ user: userId, product: productId });
  },

  async listByUser({ userId, skip, limit }) {
    const filter = { user: userId };
    const [items, total] = await Promise.all([
      Favorite.find(filter)
        .populate("product")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Favorite.countDocuments(filter),
    ]);
    return { items, total };
  },
};
