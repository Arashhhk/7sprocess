import { Payment } from "@/models/Payment";

export const paymentRepository = {
  create(data) {
    return Payment.create(data);
  },

  findById(id) {
    return Payment.findById(id).exec();
  },

  findByOrderId(orderId) {
    return Payment.find({ order: orderId }).sort({ createdAt: -1 }).exec();
  },

  findByProviderReference(providerReference) {
    return Payment.findOne({ providerReference }).exec();
  },

  updateStatus(id, status, extra = {}) {
    return Payment.findByIdAndUpdate(id, { status, ...extra }, { new: true }).exec();
  },

  async list({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate("user", "name email")
        .populate("order", "orderNumber")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Payment.countDocuments(filter),
    ]);
    return { items, total };
  },

  async stats() {
    const rows = await Payment.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$amount" } } },
    ]);
    return rows.reduce((acc, r) => ({ ...acc, [r._id]: { count: r.count, total: r.total } }), {});
  },
};
