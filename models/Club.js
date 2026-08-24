import mongoose from "mongoose";
import crypto from "crypto";
import { CLUB_ACCESS_SOURCE } from "@/config/constants";

/**
 * ClubAccess -- a temporary, revocable token that grants a user entry to the
 * single public Club room. A user does NOT permanently belong to the Club:
 * this document (and therefore the user's access) disappears automatically
 * once `expiresAt` passes.
 *
 * Access is granted either:
 *  - "order": automatically, right after a successful order (see
 *    services/order.service.js -> services/club.service.js#grantAccessForOrder)
 *  - "demo": only while Settings.clubDemoMode is true, so the project can be
 *    demonstrated without placing real orders (see #enterDemo)
 *
 * The model name stays "Club" (file stays Club.js) to avoid touching
 * anything outside the Club feature, but it no longer represents an
 * owned/persistent club -- it represents one user's temporary pass.
 */
const clubAccessSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    token: { type: String, required: true, unique: true, default: () => crypto.randomBytes(24).toString("hex") },
    source: { type: String, enum: Object.values(CLUB_ACCESS_SOURCE), required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    // The moment this pass stops being valid. Configurable duration (Admin
    // Panel -> Settings -> "Club Join Duration"), default 30 minutes.
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// A user only ever has one active pass at a time -- re-entering (a new
// order, or re-entering demo mode) replaces the previous one rather than
// stacking.
clubAccessSchema.index({ user: 1 }, { unique: true });

// Primary expiry mechanism, matching the rest of the app's TTL/cleanup
// architecture (see ChatRoom/ChatMessage): MongoDB itself deletes expired
// passes automatically in the background.
clubAccessSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ClubAccess = mongoose.models.Club || mongoose.model("Club", clubAccessSchema);
