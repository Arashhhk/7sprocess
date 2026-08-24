import { AppError } from "@/lib/apiError";
import { chatRoomRepository } from "@/repositories/chatRoom.repository";
import { chatMessageRepository } from "@/repositories/chatMessage.repository";
import { clubRepository } from "@/repositories/club.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { env } from "@/config/env";
import { logger } from "@/lib/logger";
import { notificationService } from "@/services/notification.service";
import { NOTIFICATION_TYPE } from "@/config/constants";

const TYPING_STALE_MS = 8_000;

export const chatService = {
  /**
   * Creates the private, time-limited chat room that opens as soon as a
   * Club chat request is accepted. The room (and every message sent inside
   * it) carries an `expiresAt` used both by application-level checks and by
   * MongoDB TTL indexes, so the chat disappears automatically once the
   * configured duration elapses — "store only active chats". If
   * `capExpiresAt` is provided (the earlier of the two members' Club token
   * expiries), the room's expiry is capped to it, so a private chat never
   * outlives either member's Club access.
   */
  async createRoomForAcceptedRequest({ clubRequestId, members, capExpiresAt }) {
    const settings = await settingsRepository.getSingleton();
    const expiryMinutes = settings.chatExpiryMinutes || env.CHAT_EXPIRY_MINUTES;
    let expiresAt = new Date(Date.now() + expiryMinutes * 60_000);
    if (capExpiresAt && capExpiresAt.getTime() < expiresAt.getTime()) {
      expiresAt = capExpiresAt;
    }

    const room = await chatRoomRepository.create({
      clubRequest: clubRequestId,
      members,
      expiresAt,
    });

    logger.info("Chat room created", { roomId: room._id.toString(), expiresAt });
    return chatRoomRepository.findById(room._id);
  },

  async getActiveRoomForUser(roomId, userId) {
    const room = await chatRoomRepository.findActiveByIdForMember(roomId, userId);
    if (!room) {
      throw AppError.notFound("Chat room not found, has expired, or you are not a member of it");
    }

    // Belt-and-braces: if either member's Club access token has since been
    // revoked/expired (independent of the room's own TTL), close the chat
    // immediately instead of letting it linger.
    const memberIds = room.members.map((m) => (m._id ?? m).toString());
    const validSet = await clubRepository.findValidForUsers(memberIds);
    const allStillValid = memberIds.every((id) => validSet.has(id));
    if (!allStillValid) {
      await chatRoomRepository.deactivateById(room._id);
      throw AppError.notFound("This private chat has closed because a member's Club access expired");
    }

    return room;
  },

  async listMyRooms(userId) {
    const rooms = await chatRoomRepository.listActiveForUser(userId);
    return Promise.all(
      rooms.map(async (room) => {
        const unreadCount = await chatMessageRepository.countUnread(room._id, userId);
        return { room, unreadCount };
      })
    );
  },

  async listMessages(roomId, userId, { page, limit, skip }) {
    await this.getActiveRoomForUser(roomId, userId);
    const { items, total } = await chatMessageRepository.listByRoom({ roomId, skip, limit });
    return { items, total, page, limit };
  },

  /**
   * Lightweight polling endpoint: returns only messages newer than `since`
   * plus the room's current live state (typing members, active flag,
   * expiresAt) in one round trip, so the client can poll every couple of
   * seconds without re-fetching full history each time.
   */
  async pollRoom(roomId, userId, since) {
    const room = await this.getActiveRoomForUser(roomId, userId);
    const messages = await chatMessageRepository.listSince({ roomId, since });
    const typingUserIds = this.getTypingMemberIds(room, userId);
    return { room, messages, typingUserIds };
  },

  async sendMessage(roomId, userId, { content, imageUrl }) {
    const room = await this.getActiveRoomForUser(roomId, userId);

    if (!content?.trim() && !imageUrl) {
      throw AppError.badRequest("Message must contain text or an image");
    }

    const message = await chatMessageRepository.create({
      room: room._id,
      sender: userId,
      content: content?.trim() || "",
      imageUrl: imageUrl || null,
      // Messages expire together with their room.
      expiresAt: room.expiresAt,
    });

    await chatRoomRepository.clearTyping(room._id, userId);

    const otherMemberIds = room.members
      .map((m) => (m._id ?? m).toString())
      .filter((id) => id !== userId.toString());

    await notificationService.notifyUsers(otherMemberIds, {
      type: NOTIFICATION_TYPE.CLUB,
      title: "New message",
      message: imageUrl && !content ? "Sent an image" : content.slice(0, 120),
      relatedId: room._id,
    });

    return message.populate("sender", "name avatar");
  },

  async setTyping(roomId, userId) {
    const room = await this.getActiveRoomForUser(roomId, userId);
    await chatRoomRepository.setTyping(room._id, userId);
  },

  /**
   * Returns the ids of members currently "typing", excluding the requesting
   * user and any stale pings (no ping refreshed in the last ~8s — the
   * client re-pings every few seconds while the user is actively typing).
   */
  getTypingMemberIds(room, excludeUserId) {
    const now = Date.now();
    return (room.typingUsers || [])
      .filter((t) => now - new Date(t.updatedAt).getTime() < TYPING_STALE_MS)
      .map((t) => (t.user._id ?? t.user).toString())
      .filter((id) => id !== excludeUserId.toString());
  },

  async markRead(roomId, userId) {
    await this.getActiveRoomForUser(roomId, userId);
    await chatMessageRepository.markRead(roomId, userId);
  },

  /**
   * Fallback/explicit cleanup, complementing MongoDB's TTL background sweep
   * (which runs automatically roughly every 60 seconds but isn't perfectly
   * instantaneous). Safe to call repeatedly / on a schedule (e.g. a Vercel
   * Cron job hitting /api/cron/cleanup-chats every few minutes) — it only
   * ever touches rooms/messages whose expiresAt has already passed.
   */
  async cleanupExpiredChats() {
    const [deactivated, deletedRooms, deletedMessages] = await Promise.all([
      chatRoomRepository.deactivateExpired(),
      chatRoomRepository.deleteExpired(),
      chatMessageRepository.deleteExpired(),
    ]);

    logger.info("Expired chat cleanup ran", {
      deactivated: deactivated.modifiedCount,
      deletedRooms: deletedRooms.deletedCount,
      deletedMessages: deletedMessages.deletedCount,
    });

    return {
      deactivatedRooms: deactivated.modifiedCount,
      deletedRooms: deletedRooms.deletedCount,
      deletedMessages: deletedMessages.deletedCount,
    };
  },

  // ---- Admin oversight ----

  async adminListRooms({ page, limit, skip, filter = {} }) {
    const { items, total } = await chatRoomRepository.listAllForAdmin({ skip, limit, filter });
    return { items, total, page, limit };
  },

  async adminGetRoom(roomId) {
    const room = await chatRoomRepository.findByIdAdmin(roomId);
    if (!room) throw AppError.notFound("Chat room not found");
    return room;
  },

  async adminListMessages(roomId, { page, limit, skip }) {
    const room = await chatRoomRepository.findByIdAdmin(roomId);
    if (!room) throw AppError.notFound("Chat room not found");
    const { items, total } = await chatMessageRepository.listByRoom({ roomId, skip, limit });
    return { items, total, page, limit };
  },

  async adminDeleteRoom(roomId) {
    const room = await chatRoomRepository.findByIdAdmin(roomId);
    if (!room) throw AppError.notFound("Chat room not found");
    await chatMessageRepository.deleteByRoom(roomId);
    await chatRoomRepository.deleteById(roomId);
  },
};
