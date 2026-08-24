import { ChatRoom } from "@/models/ChatRoom";

const MEMBER_FIELDS = "name avatar lastLoginAt";

export const chatRoomRepository = {
  create(data) {
    return ChatRoom.create(data);
  },

  findById(id) {
    return ChatRoom.findById(id).populate("members", MEMBER_FIELDS).exec();
  },

  findActiveByIdForMember(id, userId) {
    return ChatRoom.findOne({
      _id: id,
      members: userId,
      isActive: true,
      expiresAt: { $gt: new Date() },
    })
      .populate("members", MEMBER_FIELDS)
      .exec();
  },

  findActiveByClubRequest(clubRequestId) {
    return ChatRoom.findOne({
      clubRequest: clubRequestId,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).exec();
  },

  async listActiveForUser(userId) {
    return ChatRoom.find({
      members: userId,
      isActive: true,
      expiresAt: { $gt: new Date() },
    })
      .populate("members", MEMBER_FIELDS)
      .sort({ createdAt: -1 })
      .exec();
  },

  deactivateExpired() {
    return ChatRoom.updateMany(
      { isActive: true, expiresAt: { $lte: new Date() } },
      { isActive: false }
    ).exec();
  },

  /**
   * Hard-deletes rooms whose expiry has passed. This is a *fallback* to the
   * MongoDB TTL index (which handles deletion automatically in the
   * background every ~60s) — useful for scheduled/cron cleanup or
   * environments where you want deterministic, immediate removal instead of
   * waiting on the TTL monitor.
   */
  deleteExpired() {
    return ChatRoom.deleteMany({ expiresAt: { $lte: new Date() } }).exec();
  },

  countActive() {
    return ChatRoom.countDocuments({ isActive: true, expiresAt: { $gt: new Date() } });
  },

  // ---- Admin oversight ----

  findByIdAdmin(id) {
    return ChatRoom.findById(id).populate("members", MEMBER_FIELDS).populate("club", "name owner").exec();
  },

  async listAllForAdmin({ skip, limit, filter = {} }) {
    const [items, total] = await Promise.all([
      ChatRoom.find(filter)
        .populate("members", MEMBER_FIELDS)
        .populate("club", "name owner")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      ChatRoom.countDocuments(filter),
    ]);
    return { items, total };
  },

  deleteById(id) {
    return ChatRoom.findByIdAndDelete(id).exec();
  },

  /**
   * Upserts a "typing" ping for a member. Stale entries (default: older
   * than 8s) are filtered out on read (see chatService.getTypingMembers)
   * rather than pruned on every write, keeping this a single cheap update.
   */
  async setTyping(roomId, userId) {
    await ChatRoom.updateOne({ _id: roomId }, { $pull: { typingUsers: { user: userId } } });
    return ChatRoom.findByIdAndUpdate(
      roomId,
      { $push: { typingUsers: { user: userId, updatedAt: new Date() } } },
      { new: true }
    ).exec();
  },

  clearTyping(roomId, userId) {
    return ChatRoom.findByIdAndUpdate(
      roomId,
      { $pull: { typingUsers: { user: userId } } },
      { new: true }
    ).exec();
  },

  /**
   * Immediately deactivates a room -- used when either member's Club
   * access token turns out to be no longer valid, so the private chat
   * closes right away instead of lingering until its own expiresAt.
   */
  deactivateById(roomId) {
    return ChatRoom.findByIdAndUpdate(roomId, { isActive: false }, { new: true }).exec();
  },
};
