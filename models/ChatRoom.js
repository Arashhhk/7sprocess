import mongoose from "mongoose";

const chatRoomSchema = new mongoose.Schema(
  {
    // Kept for backward-compatible admin display only -- the Club room
    // itself is no longer a persistent, owned entity, so this is not set for
    // rooms created under the new Club flow.
    club: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: false, index: true },
    clubRequest: { type: mongoose.Schema.Types.ObjectId, ref: "ClubRequest", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    isActive: { type: Boolean, default: true, index: true },
    // Transient "is typing" pings. Entries older than a few seconds are
    // treated as stale by the service layer rather than actively pruned,
    // keeping writes cheap (a single upsert per keystroke burst).
    typingUsers: {
      type: [
        new mongoose.Schema(
          {
            user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            updatedAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    // The moment this room should disappear. Set to now + chatExpiryMinutes
    // at creation time.
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// Primary expiry mechanism: MongoDB's TTL monitor sweeps and deletes expired
// documents automatically (runs roughly once every 60s in the background).
chatRoomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
chatRoomSchema.index({ members: 1, isActive: 1 });

export const ChatRoom = mongoose.models.ChatRoom || mongoose.model("ChatRoom", chatRoomSchema);
