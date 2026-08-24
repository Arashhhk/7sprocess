import { Order } from "@/models/Order";

export const orderRepository = {
  create(data) {
    return Order.create(data);
  },

  findById(id) {
    return Order.findById(id).populate("user", "name email phone").exec();
  },

  findByIdForUser(id, userId) {
    return Order.findOne({ _id: id, user: userId }).exec();
  },

  findByOrderNumber(orderNumber) {
    return Order.findOne({ orderNumber }).exec();
  },

  /** Used by checkout()'s idempotency fast-path and duplicate-key fallback. */
  findByIdempotencyKey(key) {
    if (!key) return null;
    return Order.findOne({ idempotencyKey: key }).populate("user", "name email phone").exec();
  },

  async listByUser({ userId, skip, limit, sort }) {
    const filter = { user: userId };
    const [items, total] = await Promise.all([
      Order.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      Order.countDocuments(filter),
    ]);
    return { items, total };
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email phone")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      Order.countDocuments(filter),
    ]);
    return { items, total };
  },

  updateStatus(id, status, note) {
    return Order.findByIdAndUpdate(
      id,
      {
        status,
        $push: { statusHistory: { status, at: new Date(), note: note || "" } },
      },
      { new: true }
    ).exec();
  },

  updatePaymentStatus(id, paymentStatus, extra = {}) {
    return Order.findByIdAndUpdate(id, { paymentStatus, ...extra }, { new: true }).exec();
  },

  countAll() {
    return Order.countDocuments({});
  },

  countByStatus(status) {
    return Order.countDocuments({ status });
  },

  countCreatedSince(date) {
    return Order.countDocuments({ createdAt: { $gte: date } });
  },

  async revenueSince(date) {
    const result = await Order.aggregate([
      { $match: { createdAt: { $gte: date }, paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);
    return result[0]?.total ?? 0;
  },

  async revenueByDay(daysBack = 7) {
    const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
    return Order.aggregate([
      { $match: { createdAt: { $gte: since }, paymentStatus: "paid" } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: "$total" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
  },

  countOrdersByUser(userId) {
    return Order.countDocuments({ user: userId });
  },

  // ---- Analytics aggregations ----

  async revenueByMonth(monthsBack = 6) {
    const since = new Date();
    since.setMonth(since.getMonth() - monthsBack);
    return Order.aggregate([
      { $match: { createdAt: { $gte: since }, paymentStatus: "paid" } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          total: { $sum: "$total" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
  },

  async ordersByStatusBreakdown() {
    const rows = await Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
    return rows.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {});
  },

  /** Top customers by lifetime paid spend. */
  async topCustomersBySpend(limit = 10) {
    return Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: "$user", totalSpent: { $sum: "$total" }, orderCount: { $sum: 1 } } },
      { $sort: { totalSpent: -1 } },
      { $limit: limit },
      {
        $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          email: "$user.email",
          avatar: "$user.avatar",
          totalSpent: 1,
          orderCount: 1,
        },
      },
    ]);
  },

  /** Most active customers by order count (not necessarily highest spend). */
  async mostActiveCustomers(limit = 10) {
    return Order.aggregate([
      { $group: { _id: "$user", orderCount: { $sum: 1 }, lastOrderAt: { $max: "$createdAt" } } },
      { $sort: { orderCount: -1 } },
      { $limit: limit },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          email: "$user.email",
          avatar: "$user.avatar",
          orderCount: 1,
          lastOrderAt: 1,
        },
      },
    ]);
  },

  /** Orders grouped by hour-of-day (0-23, server local time via UTC hour). */
  async peakOrderHours() {
    return Order.aggregate([
      { $group: { _id: { $hour: "$createdAt" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
  },

  /** Orders grouped by day-of-week (1=Sunday ... 7=Saturday, Mongo convention). */
  async ordersByDayOfWeek() {
    return Order.aggregate([
      { $group: { _id: { $dayOfWeek: "$createdAt" }, count: { $sum: 1 }, revenue: { $sum: "$total" } } },
      { $sort: { _id: 1 } },
    ]);
  },

  async averageOrderValue({ since } = {}) {
    const match = { paymentStatus: "paid" };
    if (since) match.createdAt = { $gte: since };
    const rows = await Order.aggregate([
      { $match: match },
      { $group: { _id: null, avg: { $avg: "$total" }, count: { $sum: 1 } } },
    ]);
    return { avg: rows[0]?.avg ?? 0, count: rows[0]?.count ?? 0 };
  },

  /**
   * Repeat-customer rate: what fraction of customers who have ever ordered
   * have placed more than one order.
   */
  async repeatCustomerStats() {
    const rows = await Order.aggregate([
      { $group: { _id: "$user", orderCount: { $sum: 1 } } },
      {
        $group: {
          _id: null,
          totalCustomers: { $sum: 1 },
          repeatCustomers: { $sum: { $cond: [{ $gt: ["$orderCount", 1] }, 1, 0] } },
        },
      },
    ]);
    const totalCustomers = rows[0]?.totalCustomers ?? 0;
    const repeatCustomers = rows[0]?.repeatCustomers ?? 0;
    return {
      totalCustomers,
      repeatCustomers,
      repeatRate: totalCustomers > 0 ? repeatCustomers / totalCustomers : 0,
    };
  },

  /** Average customer lifetime value across everyone who has ever paid for an order. */
  async averageCustomerLifetimeValue() {
    const rows = await Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: "$user", spent: { $sum: "$total" } } },
      { $group: { _id: null, avgCLV: { $avg: "$spent" }, customers: { $sum: 1 } } },
    ]);
    return { avgCLV: rows[0]?.avgCLV ?? 0, customers: rows[0]?.customers ?? 0 };
  },

  /** Best-selling products by units sold (from order line items). */
  async bestSellingProducts(limit = 10) {
    return Order.aggregate([
      { $unwind: "$items" },
      { $match: { "items.product": { $ne: null } } },
      {
        $group: {
          _id: "$items.product",
          unitsSold: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.lineTotal" },
        },
      },
      { $sort: { unitsSold: -1 } },
      { $limit: limit },
      { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
      { $unwind: "$product" },
      {
        $project: {
          _id: 0,
          productId: "$_id",
          name: "$product.name",
          image: { $arrayElemAt: ["$product.images", 0] },
          unitsSold: 1,
          revenue: 1,
        },
      },
    ]);
  },

  /** Best-selling categories by units sold, joined via product -> category. */
  async bestSellingCategories(limit = 10) {
    return Order.aggregate([
      { $unwind: "$items" },
      { $match: { "items.product": { $ne: null } } },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "product" } },
      { $unwind: "$product" },
      {
        $group: {
          _id: "$product.category",
          unitsSold: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.lineTotal" },
        },
      },
      { $sort: { unitsSold: -1 } },
      { $limit: limit },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
      { $unwind: "$category" },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          title: "$category.title",
          unitsSold: 1,
          revenue: 1,
        },
      },
    ]);
  },
};
