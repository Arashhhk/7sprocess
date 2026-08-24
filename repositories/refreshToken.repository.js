import { RefreshToken } from "@/models/RefreshToken";

export const refreshTokenRepository = {
  create(data) {
    return RefreshToken.create(data);
  },

  findByHash(tokenHash) {
    return RefreshToken.findOne({ tokenHash }).exec();
  },

  revokeById(id, replacedByTokenHash = null) {
    return RefreshToken.findByIdAndUpdate(id, { revoked: true, replacedByTokenHash }).exec();
  },

  revokeAllForUser(userId) {
    return RefreshToken.updateMany({ user: userId, revoked: false }, { revoked: true }).exec();
  },

  deleteByHash(tokenHash) {
    return RefreshToken.deleteOne({ tokenHash }).exec();
  },
};
