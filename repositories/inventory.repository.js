import { InventoryTransaction } from "@/models/InventoryTransaction";

export const inventoryRepository = {
  create(data) {
    return InventoryTransaction.create(data);
  },

  async listByProduct({ productId, skip, limit }) {
    const filter = { product: productId };
    const [items, total] = await Promise.all([
      InventoryTransaction.find(filter)
        .populate("performedBy", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      InventoryTransaction.countDocuments(filter),
    ]);
    return { items, total };
  },

  async listByInventoryItem({ inventoryItemId, skip, limit }) {
    const filter = { inventoryItem: inventoryItemId };
    const [items, total] = await Promise.all([
      InventoryTransaction.find(filter)
        .populate("performedBy", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      InventoryTransaction.countDocuments(filter),
    ]);
    return { items, total };
  },

  async list({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      InventoryTransaction.find(filter)
        .populate("product", "name images price")
        .populate("inventoryItem", "name")
        .populate("performedBy", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      InventoryTransaction.countDocuments(filter),
    ]);
    return { items, total };
  },

  /**
   * Totals grouped by transaction type across a date range (or all time) —
   * powers "how much entered / sold / damaged / wasted" summaries.
   */
  async totalsByType({ since } = {}) {
    const match = since ? { createdAt: { $gte: since } } : {};
    const rows = await InventoryTransaction.aggregate([
      { $match: match },
      { $group: { _id: "$type", totalQuantity: { $sum: { $abs: "$quantity" } }, count: { $sum: 1 } } },
    ]);
    return rows.reduce((acc, r) => {
      acc[r._id] = { totalQuantity: r.totalQuantity, count: r.count };
      return acc;
    }, {});
  },

  async totalsByTypeForProduct(productId) {
    const rows = await InventoryTransaction.aggregate([
      { $match: { product: productId } },
      { $group: { _id: "$type", totalQuantity: { $sum: { $abs: "$quantity" } }, count: { $sum: 1 } } },
    ]);
    return rows.reduce((acc, r) => {
      acc[r._id] = { totalQuantity: r.totalQuantity, count: r.count };
      return acc;
    }, {});
  },
};
