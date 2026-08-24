import { ChatMessage } from "@/models/ChatMessage";

export const chatMessageRepository = {
  create(data) {
    return ChatMessage.create(data);
  },

  async listByRoom({ roomId, skip, limit }) {
    const filter = { room: roomId };
    const [items, total] = await Promise.all([
      ChatMessage.find(filter)
        .populate("sender", "name avatar")
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      ChatMessage.countDocuments(filter),
    ]);
    return { items, total };
  },

  /**
   * Messages created after `since` (used for lightweight polling — the
   * client asks "anything new since my last message id/timestamp?" instead
   * of re-fetching the whole history every few seconds).
   */
  async listSince({ roomId, since, limit = 200 }) {
    const filter = { room: roomId };
    if (since) filter.createdAt = { $gt: since };
    return ChatMessage.find(filter)
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 })
      .limit(limit)
      .exec();
  },

  deleteByRoom(roomId) {
    return ChatMessage.deleteMany({ room: roomId }).exec();
  },

  /**
   * Fallback cleanup counterpart to chatRoomRepository.deleteExpired() —
   * removes any orphaned/expired messages immediately rather than waiting
   * on the TTL monitor.
   */
  deleteExpired() {
    return ChatMessage.deleteMany({ expiresAt: { $lte: new Date() } }).exec();
  },

  /**
   * Marks every message in a room not sent by `userId` as read by them.
   * Returns the number of messages newly marked (useful for debugging /
   * telemetry, not required by callers).
   */
  markRead(roomId, userId) {
    return ChatMessage.updateMany(
      { room: roomId, sender: { $ne: userId }, "readBy.user": { $ne: userId } },
      { $push: { readBy: { user: userId, readAt: new Date() } } }
    ).exec();
  },

  countUnread(roomId, userId) {
    return ChatMessage.countDocuments({
      room: roomId,
      sender: { $ne: userId },
      "readBy.user": { $ne: userId },
    });
  },
};
