import { Product } from "@/models/Product";

export const productRepository = {
  create(data) {
    return Product.create(data);
  },

  findById(id) {
    return Product.findById(id).populate("category", "title slug").exec();
  },

  findBySlug(slug) {
    return Product.findOne({ slug }).populate("category", "title slug").exec();
  },

  findByName(name) {
    return Product.findOne({ name }).exec();
  },

  /** Batch lookup by id, used by checkout's ingredient-use resolution. */
  findByIds(ids) {
    if (!ids || !ids.length) return [];
    return Product.find({ _id: { $in: ids } }).exec();
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "title slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      Product.countDocuments(filter),
    ]);
    return { items, total };
  },

  async search({ query, skip, limit, filter = {} }) {
    const searchFilter = { ...filter, $text: { $search: query } };
    const [items, total] = await Promise.all([
      Product.find(searchFilter, { score: { $meta: "textScore" } })
        .sort({ score: { $meta: "textScore" } })
        .populate("category", "title slug")
        .skip(skip)
        .limit(limit)
        .exec(),
      Product.countDocuments(searchFilter),
    ]);
    return { items, total };
  },

  updateById(id, update) {
    return Product.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return Product.findByIdAndDelete(id).exec();
  },

  findManyByIds(ids) {
    return Product.find({ _id: { $in: ids } }).exec();
  },

  decrementStock(id, quantity) {
    return Product.findByIdAndUpdate(
      id,
      { $inc: { stock: -quantity, soldCount: quantity } },
      { new: true }
    ).exec();
  },

  slugExists(slug, excludeId) {
    const filter = { slug };
    if (excludeId) filter._id = { $ne: excludeId };
    return Product.exists(filter);
  },

  countAll() {
    return Product.countDocuments({});
  },

  countByFilter(filter) {
    return Product.countDocuments(filter);
  },

  topSelling(limit = 5) {
    return Product.find({}).sort({ soldCount: -1 }).limit(limit).exec();
  },

  lowStock(threshold = 5, limit = 10) {
    return Product.find({ stock: { $lte: threshold }, isAvailable: true })
      .sort({ stock: 1 })
      .limit(limit)
      .exec();
  },
};
