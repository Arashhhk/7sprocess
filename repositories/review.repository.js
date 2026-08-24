import { Review } from "@/models/Review";

export const reviewRepository = {
  create(data) {
    return Review.create(data);
  },

  findById(id) {
    return Review.findById(id).populate("user", "name avatar").populate("product", "name images").exec();
  },

  findByUserAndProduct(userId, productId) {
    return Review.findOne({ user: userId, product: productId }).exec();
  },

  async list({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      Review.find(filter)
        .populate("user", "name avatar")
        .populate("product", "name images")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Review.countDocuments(filter),
    ]);
    return { items, total };
  },

  updateById(id, update) {
    return Review.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return Review.findByIdAndDelete(id).exec();
  },

  async productRatingStats(productId) {
    const rows = await Review.aggregate([
      { $match: { product: productId, status: "approved" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    return { avg: rows[0]?.avg ?? 0, count: rows[0]?.count ?? 0 };
  },

  countByStatus(status) {
    return Review.countDocuments({ status });
  },
};
