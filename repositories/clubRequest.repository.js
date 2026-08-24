import { ClubRequest } from "@/models/ClubRequest";
import { CLUB_REQUEST_STATUS } from "@/config/constants";

const USER_FIELDS = "name avatar lastLoginAt";

/**
 * clubRequestRepository -- persistence for peer-to-peer chat requests sent
 * inside the public Club room (User A -> User B -> Accept/Reject).
 */
export const clubRequestRepository = {
  create(data) {
    return ClubRequest.create(data);
  },

  findById(id) {
    return ClubRequest.findById(id).populate("fromUser", USER_FIELDS).populate("toUser", USER_FIELDS).exec();
  },

  findPendingBetween(fromUser, toUser) {
    return ClubRequest.findOne({ fromUser, toUser, status: CLUB_REQUEST_STATUS.PENDING }).exec();
  },

  /** Requests the given user has sent that are still awaiting a decision. */
  async listOutgoing(userId) {
    return ClubRequest.find({ fromUser: userId, status: CLUB_REQUEST_STATUS.PENDING })
      .populate("toUser", USER_FIELDS)
      .sort({ createdAt: -1 })
      .exec();
  },

  /** Requests the given user has received that are still awaiting a decision. */
  async listIncoming(userId) {
    return ClubRequest.find({ toUser: userId, status: CLUB_REQUEST_STATUS.PENDING })
      .populate("fromUser", USER_FIELDS)
      .sort({ createdAt: -1 })
      .exec();
  },

  updateStatus(id, status) {
    return ClubRequest.findByIdAndUpdate(id, { status, decidedAt: new Date() }, { new: true }).exec();
  },
};
