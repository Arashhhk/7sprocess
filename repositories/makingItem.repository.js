import { MakingItem } from "@/models/MakingItem";

export const makingItemRepository = {
  create(data) {
    return MakingItem.create(data);
  },

  findById(id) {
    return MakingItem.findById(id).exec();
  },

  /**
   * Batch lookup by name, used at checkout time to resolve each custom
   * drink's layers (which reference a MakingItem by name, same as cart
   * layer data) back to their `use` ingredient mapping in one query
   * instead of one query per layer.
   */
  findByNames(names) {
    if (!names || !names.length) return [];
    return MakingItem.find({ name: { $in: names } }).exec();
  },

  async list({ availableOnly = false } = {}) {
    const filter = availableOnly ? { isAvailable: true } : {};
    return MakingItem.find(filter).sort({ displayOrder: 1, createdAt: 1 }).exec();
  },

  update(id, data) {
    return MakingItem.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec();
  },

  delete(id) {
    return MakingItem.findByIdAndDelete(id).exec();
  },
};
