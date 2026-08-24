import { Discount } from "@/models/Discount";

export const discountRepository = {
  create(data) {
    return Discount.create(data);
  },

  findById(id) {
    return Discount.findById(id).exec();
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      Discount.find(filter)
        .populate("product", "name")
        .populate("category", "title")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      Discount.countDocuments(filter),
    ]);
    return { items, total };
  },

  findActiveForProduct(productId) {
    const now = new Date();
    return Discount.findOne({
      scope: "product",
      product: productId,
      isActive: true,
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).exec();
  },

  findActiveForCategory(categoryId) {
    const now = new Date();
    return Discount.findOne({
      scope: "category",
      category: categoryId,
      isActive: true,
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).exec();
  },

  updateById(id, update) {
    return Discount.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return Discount.findByIdAndDelete(id).exec();
  },
};
