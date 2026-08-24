import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { TOKEN_TYPE } from "@/config/constants";
import { AppError } from "@/lib/apiError";

/**
 * @param {{ sub: string, role: string }} payload
 */
export function signAccessToken(payload) {
  return jwt.sign({ ...payload, type: TOKEN_TYPE.ACCESS }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

/**
 * @param {{ sub: string, jti: string }} payload
 */
export function signRefreshToken(payload) {
  return jwt.sign({ ...payload, type: TOKEN_TYPE.REFRESH }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    if (decoded.type !== TOKEN_TYPE.ACCESS) {
      throw AppError.unauthorized("Invalid token type");
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.unauthorized(mapJwtError(error));
  }
}

export function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
    if (decoded.type !== TOKEN_TYPE.REFRESH) {
      throw AppError.unauthorized("Invalid token type");
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.unauthorized(mapJwtError(error));
  }
}

function mapJwtError(error) {
  if (error?.name === "TokenExpiredError") return "Token has expired";
  if (error?.name === "JsonWebTokenError") return "Invalid token";
  return "Authentication failed";
}

/**
 * Converts a duration string like "15m", "7d", "30d" into milliseconds.
 * Supports s / m / h / d units. Falls back to treating the value as seconds
 * if it's a bare number.
 */
export function durationToMs(duration) {
  const match = /^(\d+)(s|m|h|d)$/.exec(duration);
  if (!match) {
    const asNumber = Number(duration);
    return Number.isFinite(asNumber) ? asNumber * 1000 : 0;
  }
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * multipliers[unit];
}
