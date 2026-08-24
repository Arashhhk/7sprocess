import mongoose from "mongoose";
import { CLUB_REQUEST_STATUS } from "@/config/constants";

/**
 * ClubRequest -- a direct chat request between two users who are both
 * currently inside the public Club room. Users cannot chat directly; User A
 * sends a request to User B, who can Accept (opens a private ChatRoom, see
 * services/chat.service.js#createRoomForAcceptedRequest) or Reject (nothing
 * is created).
 *
 * The model/file name stays "ClubRequest"/"ClubRequest.js" to avoid
 * touching anything outside the Club feature, but it no longer represents a
 * request to join someone's owned club -- it represents a peer-to-peer chat
 * request inside the shared Club room.
 */
const clubRequestSchema = new mongoose.Schema(
  {
    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    toUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: {
      type: String,
      enum: Object.values(CLUB_REQUEST_STATUS),
      default: CLUB_REQUEST_STATUS.PENDING,
      index: true,
    },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// A user cannot send a second simultaneous pending request to the same
// person.
clubRequestSchema.index(
  { fromUser: 1, toUser: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: CLUB_REQUEST_STATUS.PENDING } }
);

export const ClubRequest =
  mongoose.models.ClubRequest || mongoose.model("ClubRequest", clubRequestSchema);
