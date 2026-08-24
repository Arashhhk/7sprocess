import { User } from "@/models/User";

export const userRepository = {
  create(data) {
    return User.create(data);
  },

  findById(id, { withPassword = false } = {}) {
    const query = User.findById(id);
    if (withPassword) query.select("+passwordHash");
    return query.exec();
  },

  findByEmail(email, { withPassword = false } = {}) {
    const query = User.findOne({ email: email.toLowerCase() });
    if (withPassword) query.select("+passwordHash");
    return query.exec();
  },

  updateById(id, update) {
    return User.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  setLastLogin(id) {
    return User.findByIdAndUpdate(id, { lastLoginAt: new Date() }).exec();
  },

  markHasOrdered(id) {
    return User.findByIdAndUpdate(id, { hasOrdered: true }).exec();
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      User.find(filter).sort(sort).skip(skip).limit(limit).exec(),
      User.countDocuments(filter),
    ]);
    return { items, total };
  },

  setActive(id, isActive) {
    return User.findByIdAndUpdate(id, { isActive }, { new: true }).exec();
  },

  setRole(id, role) {
    return User.findByIdAndUpdate(id, { role }, { new: true }).exec();
  },

  countByRole(role) {
    return User.countDocuments({ role });
  },

  countAll() {
    return User.countDocuments({});
  },

  countCreatedSince(date) {
    return User.countDocuments({ createdAt: { $gte: date } });
  },

  /** "Online now" — real, honest approximation from lastLoginAt recency. */
  countOnlineSince(date) {
    return User.countDocuments({ lastLoginAt: { $gte: date } });
  },

  countReturning() {
    return User.countDocuments({ hasOrdered: true });
  },

  async growthByDay(daysBack = 30) {
    const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
    return User.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
  },
};
