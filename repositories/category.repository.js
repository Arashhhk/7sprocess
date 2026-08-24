import { Category } from "@/models/Category";

export const categoryRepository = {
  create(data) {
    return Category.create(data);
  },

  findById(id) {
    return Category.findById(id).exec();
  },

  findBySlug(slug) {
    return Category.findOne({ slug }).exec();
  },

  async list({ skip, limit, sort, filter = {} } = {}) {
    if (skip === undefined) {
      // Unpaginated convenience path for storefront dropdown/nav usage.
      const items = await Category.find(filter).sort(sort || { order: 1 }).exec();
      return { items, total: items.length };
    }
    const [items, total] = await Promise.all([
      Category.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      Category.countDocuments(filter),
    ]);
    return { items, total };
  },

  updateById(id, update) {
    return Category.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return Category.findByIdAndDelete(id).exec();
  },

  countAll() {
    return Category.countDocuments({});
  },

  slugExists(slug, excludeId) {
    const filter = { slug };
    if (excludeId) filter._id = { $ne: excludeId };
    return Category.exists(filter);
  },
};
