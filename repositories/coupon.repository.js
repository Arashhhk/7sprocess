import { Coupon } from "@/models/Coupon";

export const couponRepository = {
  create(data) {
    return Coupon.create(data);
  },

  findById(id) {
    return Coupon.findById(id).exec();
  },

  findByCode(code) {
    return Coupon.findOne({ code: code.toUpperCase() }).exec();
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      Coupon.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      Coupon.countDocuments(filter),
    ]);
    return { items, total };
  },

  updateById(id, update) {
    return Coupon.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return Coupon.findByIdAndDelete(id).exec();
  },

  incrementUsage(id) {
    return Coupon.findByIdAndUpdate(id, { $inc: { usedCount: 1 } }, { new: true }).exec();
  },

  codeExists(code, excludeId) {
    const filter = { code: code.toUpperCase() };
    if (excludeId) filter._id = { $ne: excludeId };
    return Coupon.exists(filter);
  },
};
