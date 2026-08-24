import { env } from "@/config/env";
import { ROLES } from "@/config/constants";
import { AppError } from "@/lib/apiError";
import { hashPassword, comparePassword } from "@/lib/password";
import { signAccessToken, signRefreshToken, verifyRefreshToken, durationToMs } from "@/lib/jwt";
import { sha256, generateId } from "@/lib/crypto";
import { userRepository } from "@/repositories/user.repository";
import { refreshTokenRepository } from "@/repositories/refreshToken.repository";
import { loginHistoryRepository } from "@/repositories/loginHistory.repository";
import { logger } from "@/lib/logger";

/**
 * Issues a fresh access + refresh token pair for a user, persisting a hash
 * of the refresh token (never the raw token) so it can be looked up,
 * rotated, or revoked later.
 */
async function issueTokenPair(user, meta = {}) {
  const jti = generateId();

  const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  const refreshToken = signRefreshToken({ sub: user._id.toString(), jti });

  const expiresAt = new Date(Date.now() + durationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await refreshTokenRepository.create({
    user: user._id,
    tokenHash: sha256(refreshToken),
    userAgent: meta.userAgent ?? null,
    ip: meta.ip ?? null,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

export const authService = {
  async register({ name, email, password, phone }, meta) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw AppError.conflict("An account with this email already exists");
    }

    const passwordHash = await hashPassword(password);
    const user = await userRepository.create({
      name,
      email,
      passwordHash,
      phone,
      role: ROLES.USER,
    });

    const tokens = await issueTokenPair(user, meta);
    logger.info("User registered", { userId: user._id.toString() });

    return { user, ...tokens };
  },

  async login({ email, password }, meta) {
    const user = await userRepository.findByEmail(email, { withPassword: true });
    if (!user || user.isDeleted) {
      throw AppError.unauthorized("Invalid email or password");
    }
    if (!user.isActive) {
      await loginHistoryRepository.record({ user: user._id, ...meta, success: false, reason: "deactivated" });
      throw AppError.forbidden("This account has been deactivated");
    }
    if (user.accountStatus === "banned") {
      await loginHistoryRepository.record({ user: user._id, ...meta, success: false, reason: "banned" });
      throw AppError.forbidden("This account has been banned");
    }
    if (
      user.accountStatus === "suspended" &&
      (!user.suspendedUntil || user.suspendedUntil > new Date())
    ) {
      await loginHistoryRepository.record({ user: user._id, ...meta, success: false, reason: "suspended" });
      throw AppError.forbidden(
        user.statusReason ? `Account suspended: ${user.statusReason}` : "This account is suspended"
      );
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      await loginHistoryRepository.record({
        user: user._id,
        ...meta,
        success: false,
        reason: "invalid_password",
      });
      throw AppError.unauthorized("Invalid email or password");
    }

    await userRepository.setLastLogin(user._id);
    await loginHistoryRepository.record({ user: user._id, ...meta, success: true });
    const tokens = await issueTokenPair(user, meta);
    logger.info("User logged in", { userId: user._id.toString() });

    return { user, ...tokens };
  },

  /**
   * Rotates a refresh token: verifies signature+expiry, confirms it hasn't
   * already been revoked/used (reuse detection), issues a brand new pair,
   * and revokes the old one. If a revoked token is presented again (reuse
   * of a stolen/rotated-out token), every session for that user is revoked
   * as a precaution.
   */
  async refresh(rawRefreshToken, meta) {
    if (!rawRefreshToken) {
      throw AppError.unauthorized("Refresh token is required");
    }

    const decoded = verifyRefreshToken(rawRefreshToken);
    const tokenHash = sha256(rawRefreshToken);
    const stored = await refreshTokenRepository.findByHash(tokenHash);

    if (!stored) {
      throw AppError.unauthorized("Refresh token not recognized");
    }

    if (stored.revoked) {
      // Reuse of a rotated-out (or logged-out) token is a strong signal of
      // token theft — revoke the entire session family for safety.
      await refreshTokenRepository.revokeAllForUser(stored.user);
      logger.warn("Refresh token reuse detected — all sessions revoked", {
        userId: stored.user.toString(),
      });
      throw AppError.unauthorized("Refresh token has already been used. Please log in again.");
    }

    if (stored.expiresAt < new Date()) {
      throw AppError.unauthorized("Refresh token has expired");
    }

    const user = await userRepository.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw AppError.unauthorized("User no longer exists or is deactivated");
    }

    const tokens = await issueTokenPair(user, meta);
    await refreshTokenRepository.revokeById(stored._id, sha256(tokens.refreshToken));

    return { user, ...tokens };
  },

  async logout(rawRefreshToken) {
    if (!rawRefreshToken) return;
    const tokenHash = sha256(rawRefreshToken);
    await refreshTokenRepository.deleteByHash(tokenHash);
  },

  async logoutAllSessions(userId) {
    await refreshTokenRepository.revokeAllForUser(userId);
  },

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    return user;
  },

  async updateProfile(userId, update) {
    const user = await userRepository.updateById(userId, update);
    if (!user) throw AppError.notFound("User not found");
    return user;
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await userRepository.findById(userId, { withPassword: true });
    if (!user) throw AppError.notFound("User not found");

    const isMatch = await comparePassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw AppError.unauthorized("Current password is incorrect");
    }

    user.passwordHash = await hashPassword(newPassword);
    await user.save();

    // Force re-login everywhere else for safety after a password change.
    await refreshTokenRepository.revokeAllForUser(userId);
  },

  async addAddress(userId, address) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    if (address.isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    user.addresses.push(address);
    await user.save();
    return user;
  },

  async removeAddress(userId, addressId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    user.addresses = user.addresses.filter((a) => a._id.toString() !== addressId);
    await user.save();
    return user;
  },
};
