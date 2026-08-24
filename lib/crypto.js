import { createHash, randomUUID, randomBytes } from "crypto";

/**
 * Deterministic hash for storing refresh tokens at rest while still being
 * able to look them up by hash (bcrypt's random salt would make every hash
 * different, which rules out indexed queries). SHA-256 is appropriate here
 * because the refresh token itself already has high entropy (it's a signed
 * JWT with a random jti) — this isn't a low-entropy secret like a password.
 */
export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function generateId() {
  return randomUUID();
}

export function generateRandomToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}
