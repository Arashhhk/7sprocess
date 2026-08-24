import { InventoryItem } from "@/models/InventoryItem";

export const inventoryItemRepository = {
  create(data) {
    return InventoryItem.create(data);
  },

  findById(id) {
    return InventoryItem.findById(id).exec();
  },

  findByName(name) {
    return InventoryItem.findOne({ name }).exec();
  },

  /** Batch lookup by name, used by checkout's ingredient-use resolution. */
  findByNames(names) {
    if (!names || !names.length) return [];
    return InventoryItem.find({ name: { $in: names } }).exec();
  },

  list() {
    return InventoryItem.find({}).sort({ name: 1 }).exec();
  },

  updateById(id, data) {
    return InventoryItem.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec();
  },

  deleteById(id) {
    return InventoryItem.findByIdAndDelete(id).exec();
  },
};
