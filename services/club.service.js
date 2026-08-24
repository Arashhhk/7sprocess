import { AppError } from "@/lib/apiError";
import { clubRepository } from "@/repositories/club.repository";
import { clubRequestRepository } from "@/repositories/clubRequest.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { notificationService } from "@/services/notification.service";
import { chatService } from "@/services/chat.service";
import { CLUB_ACCESS_SOURCE, CLUB_REQUEST_STATUS, NOTIFICATION_TYPE } from "@/config/constants";
import { logger } from "@/lib/logger";

function idOf(value) {
  return (value?._id ?? value)?.toString();
}

/**
 * Shapes a raw ClubAccess document into the "my access" payload the
 * frontend needs to render a countdown and gate the room.
 */
function toAccessView(access) {
  if (!access) return { hasAccess: false };
  const msRemaining = new Date(access.expiresAt).getTime() - Date.now();
  return {
    hasAccess: msRemaining > 0,
    source: access.source,
    expiresAt: access.expiresAt,
    msRemaining: Math.max(0, msRemaining),
  };
}

export const clubService = {
  /**
   * Called by orderService right after a successful order. This is the
   * ONLY normal way (outside Demo Mode) a user becomes eligible for the
   * Club -- access is never permanent, always a fresh, time-limited token.
   */
  async grantAccessForOrder(userId, orderId) {
    const settings = await settingsRepository.getSingleton();
    const expiresAt = new Date(Date.now() + settings.clubJoinDurationMinutes * 60_000);

    const access = await clubRepository.grant({
      user: userId,
      source: CLUB_ACCESS_SOURCE.ORDER,
      order: orderId,
      expiresAt,
    });

    logger.info("Club access granted for order", { userId: userId.toString(), expiresAt });
    return access;
  },

  /**
   * Called by orderService when an order is refunded/cancelled. Only
   * revokes access if it was actually THIS order that granted the user's
   * current pass -- if they've since placed a newer order (or entered via
   * Demo Mode), their current access is untouched, since a user only ever
   * holds one access record and `grant()` already replaced the reference
   * the moment that newer order/demo-entry happened.
   */
  async revokeAccessForOrder(userId, orderId) {
    const revoked = await clubRepository.revokeIfGrantedByOrder(userId, orderId);
    if (revoked) {
      logger.info("Club access revoked (order refunded/cancelled)", {
        userId: userId.toString(),
        orderId: orderId.toString(),
      });
    }
    return revoked;
  },

  /**
   * Demo Mode: lets any logged-in user enter the Club exactly as if they'd
   * just placed a successful order, so the project can be demonstrated to
   * customers without real orders. Only works while Settings.clubDemoMode
   * is true.
   */
  async enterDemo(userId) {
    const settings = await settingsRepository.getSingleton();
    if (!settings.clubDemoMode) {
      throw AppError.forbidden("Demo Mode is currently disabled for the Club");
    }

    const expiresAt = new Date(Date.now() + settings.clubJoinDurationMinutes * 60_000);
    const access = await clubRepository.grant({
      user: userId,
      source: CLUB_ACCESS_SOURCE.DEMO,
      order: null,
      expiresAt,
    });

    logger.info("Club demo access granted", { userId: userId.toString(), expiresAt });
    return access;
  },

  /** The current user's own Club access status (for the countdown badge). */
  async getMyAccess(userId) {
    const [access, settings] = await Promise.all([
      clubRepository.findValidForUser(userId),
      settingsRepository.getSingleton(),
    ]);
    return { ...toAccessView(access), demoModeEnabled: settings.clubDemoMode };
  },

  async assertValidAccess(userId) {
    const access = await clubRepository.findValidForUser(userId);
    if (!access) {
      throw AppError.forbidden("Your Club access has expired or you haven't entered the Club yet");
    }
    return access;
  },

  /**
   * The public Club room: every other user whose token is currently valid,
   * decorated with the viewer's relationship to each of them (none / a
   * pending outgoing request / a pending incoming request / an open chat).
   */
  async getRoom(userId) {
    await this.assertValidAccess(userId);

    const members = await clubRepository.listOtherValidMembers(userId);
    const [outgoing, incoming, myRooms] = await Promise.all([
      clubRequestRepository.listOutgoing(userId),
      clubRequestRepository.listIncoming(userId),
      chatService.listMyRooms(userId),
    ]);

    const outgoingByTarget = new Map(outgoing.map((r) => [idOf(r.toUser), r]));
    const openChatByMember = new Map();
    const myChats = myRooms.map(({ room, unreadCount }) => {
      const otherMember = room.members.find((m) => idOf(m) !== userId.toString());
      openChatByMember.set(idOf(otherMember), room);
      return { room, unreadCount, otherMember };
    });

    const decoratedMembers = members.map((m) => {
      const memberId = idOf(m.user);
      const openRoom = openChatByMember.get(memberId);
      const pendingRequest = outgoingByTarget.get(memberId);
      return {
        user: m.user,
        chatStatus: openRoom ? "chat_open" : pendingRequest ? "pending" : "none",
        roomId: openRoom?._id ?? null,
        requestId: pendingRequest?._id ?? null,
      };
    });

    return {
      members: decoratedMembers,
      incomingRequests: incoming,
      myChats,
    };
  },

  /** User A sends a chat request to User B. */
  async sendChatRequest(fromUserId, toUserId) {
    if (fromUserId.toString() === toUserId.toString()) {
      throw AppError.badRequest("You cannot send a chat request to yourself");
    }

    await this.assertValidAccess(fromUserId);
    const targetAccess = await clubRepository.findValidForUser(toUserId);
    if (!targetAccess) {
      throw AppError.notFound("This user is not currently in the Club");
    }

    const existing = await clubRequestRepository.findPendingBetween(fromUserId, toUserId);
    if (existing) {
      throw AppError.conflict("You already have a pending request with this user");
    }

    const request = await clubRequestRepository.create({ fromUser: fromUserId, toUser: toUserId });

    await notificationService.notifyUser(toUserId, {
      type: NOTIFICATION_TYPE.CLUB,
      title: "New chat request",
      message: "Someone in the Club wants to chat with you.",
      relatedId: request._id,
    });

    return request;
  },

  /** User B accepts or rejects a pending chat request from User A. */
  async decideRequest(userId, requestId, decision) {
    const request = await clubRequestRepository.findById(requestId);
    if (!request) throw AppError.notFound("Chat request not found");
    if (idOf(request.toUser) !== userId.toString()) {
      throw AppError.forbidden("Only the recipient can decide on this chat request");
    }
    if (request.status !== CLUB_REQUEST_STATUS.PENDING) {
      throw AppError.conflict(`This request has already been ${request.status}`);
    }

    if (decision === "reject") {
      const updated = await clubRequestRepository.updateStatus(requestId, CLUB_REQUEST_STATUS.REJECTED);
      await notificationService.notifyUser(idOf(request.fromUser), {
        type: NOTIFICATION_TYPE.CLUB,
        title: "Chat request declined",
        message: "Your Club chat request was declined.",
        relatedId: request._id,
      });
      return { request: updated, chatRoom: null };
    }

    // decision === "accept" -- both users must STILL hold valid Club access
    // at the moment of acceptance.
    await this.assertValidAccess(userId);
    const requesterAccess = await clubRepository.findValidForUser(idOf(request.fromUser));
    if (!requesterAccess) {
      throw AppError.conflict("This user's Club access has expired");
    }

    const updatedRequest = await clubRequestRepository.updateStatus(requestId, CLUB_REQUEST_STATUS.ACCEPTED);

    // Cap the private chat's lifetime to whichever Club token expires
    // first, on top of the normal chat-expiry setting -- this is what makes
    // the private chat automatically close the moment either user's Club
    // token expires, entirely through the existing TTL/expiry system (no
    // parallel mechanism).
    const myAccess = await clubRepository.findValidForUser(userId);
    const capExpiresAt = new Date(
      Math.min(new Date(myAccess.expiresAt).getTime(), new Date(requesterAccess.expiresAt).getTime())
    );

    const chatRoom = await chatService.createRoomForAcceptedRequest({
      clubRequestId: request._id,
      members: [idOf(request.fromUser), idOf(request.toUser)],
      capExpiresAt,
    });

    await notificationService.notifyUser(idOf(request.fromUser), {
      type: NOTIFICATION_TYPE.CLUB,
      title: "Chat request accepted",
      message: "Your Club chat request was accepted. A private chat is now open for a limited time.",
      relatedId: chatRoom._id,
    });

    return { request: updatedRequest, chatRoom };
  },

  // ---- Admin operations ----

  /**
   * Deterministic fallback cleanup, run by the same cron as
   * chatService.cleanupExpiredChats -- MongoDB's TTL index already deletes
   * expired Club access tokens in the background, this just lets that be
   * forced/scheduled explicitly instead of only relying on the ~60s sweep.
   */
  async cleanupExpiredAccess() {
    const deleted = await clubRepository.deleteExpired();
    logger.info("Expired Club access cleanup ran", { deletedTokens: deleted.deletedCount });
    return { deletedClubAccessTokens: deleted.deletedCount };
  },

  /** Lists every currently-active Club access token (who's in the Club right now). */
  async adminListActive({ page, limit, skip, sort }) {
    const { items, total } = await clubRepository.list({
      skip,
      limit,
      sort,
      filter: { expiresAt: { $gt: new Date() } },
    });
    return { items, total, page, limit };
  },

  async adminRevokeAccess(id) {
    const access = await clubRepository.findById(id);
    if (!access) throw AppError.notFound("Club access record not found");
    await clubRepository.deleteById(id);
    await notificationService.notifyUser(idOf(access.user), {
      type: NOTIFICATION_TYPE.CLUB,
      title: "Removed from Club",
      message: "An admin has ended your Club access.",
      relatedId: access._id,
    });
    return access;
  },
};
