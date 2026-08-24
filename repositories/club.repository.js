import { ClubAccess } from "@/models/Club";

const MEMBER_FIELDS = "name avatar lastLoginAt email";

/**
 * clubAccessRepository -- persistence for temporary Club access tokens.
 * Export name stays `clubRepository` (and the file stays club.repository.js)
 * so every existing import across the app (e.g. dashboard.service.js) keeps
 * working unchanged.
 */
export const clubRepository = {
  /**
   * Grants (or replaces) a user's Club access token. A user only ever has
   * one active pass, so re-entering overwrites the previous one instead of
   * creating a second row.
   */
  grant({ user, source, order = null, expiresAt }) {
    return ClubAccess.findOneAndUpdate(
      { user },
      { user, source, order, expiresAt, token: undefined },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    ).exec();
  },

  findValidForUser(userId) {
    return ClubAccess.findOne({ user: userId, expiresAt: { $gt: new Date() } })
      .populate("user", MEMBER_FIELDS)
      .exec();
  },

  /**
   * Every other user currently holding a valid Club pass -- the public
   * room's "online members" list.
   */
  async listOtherValidMembers(excludeUserId) {
    return ClubAccess.find({ user: { $ne: excludeUserId }, expiresAt: { $gt: new Date() } })
      .populate("user", MEMBER_FIELDS)
      .sort({ createdAt: -1 })
      .exec();
  },

  /**
   * Bulk validity check used when re-verifying a private chat room's
   * members still both hold valid Club access.
   */
  async findValidForUsers(userIds) {
    const rows = await ClubAccess.find({
      user: { $in: userIds },
      expiresAt: { $gt: new Date() },
    })
      .select("user")
      .exec();
    return new Set(rows.map((r) => r.user.toString()));
  },

  countActive() {
    return ClubAccess.countDocuments({ expiresAt: { $gt: new Date() } });
  },

  /**
   * Hard-deletes access tokens whose expiry has passed. This is a
   * *fallback* to the MongoDB TTL index (which handles deletion
   * automatically in the background every ~60s) — same pattern as
   * chatRoomRepository.deleteExpired, used by the shared cron cleanup job.
   */
  deleteExpired() {
    return ClubAccess.deleteMany({ expiresAt: { $lte: new Date() } }).exec();
  },

  // ---- Admin oversight ----

  findById(id) {
    return ClubAccess.findById(id).populate("user", MEMBER_FIELDS).exec();
  },

  async list({ skip, limit, sort, filter = {} }) {
    const [items, total] = await Promise.all([
      ClubAccess.find(filter).populate("user", MEMBER_FIELDS).sort(sort).skip(skip).limit(limit).exec(),
      ClubAccess.countDocuments(filter),
    ]);
    return { items, total };
  },

  /** Admin force-revoke: immediately ends a user's Club access. */
  deleteById(id) {
    return ClubAccess.findByIdAndDelete(id).exec();
  },

  /**
   * Revokes a user's Club access ONLY IF it was granted by this exact
   * order -- a single atomic findOneAndDelete, so there's no separate
   * "check whose order this is, then delete" step that could race. If the
   * user has since placed a newer order (which replaced their access to
   * point at that order instead, per `grant`'s upsert-by-user behavior),
   * this correctly does nothing: the filter simply won't match.
   */
  revokeIfGrantedByOrder(userId, orderId) {
    return ClubAccess.findOneAndDelete({ user: userId, order: orderId }).exec();
  },
};
