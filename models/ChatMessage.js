import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "ChatRoom", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, trim: true, maxlength: 2000, default: "" },
    imageUrl: { type: String, default: null },
    // Real read-receipt data — powers "seen" ticks and unread counts.
    readBy: {
      type: [
        new mongoose.Schema(
          {
            user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            readAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    // Mirrors the parent room's expiresAt at the time the message was sent,
    // so messages disappear via TTL together with (or before) their room —
    // "store only active chats" is enforced at the message level too.
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

chatMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
chatMessageSchema.index({ room: 1, createdAt: 1 });

export const ChatMessage =
  mongoose.models.ChatMessage || mongoose.model("ChatMessage", chatMessageSchema);
