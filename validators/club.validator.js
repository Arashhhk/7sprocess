import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

export const sendChatRequestSchema = z.object({
  toUserId: objectIdSchema,
});

export const decideRequestSchema = z.object({
  decision: z.enum(["accept", "reject"]),
});

// A message needs at least text or an image — enforced in chatService
// (imageUrl comes from a prior /api/upload call, the same endpoint product
// images already use).
export const sendMessageSchema = z.object({
  content: z.string().trim().max(2000).optional().default(""),
  imageUrl: z.string().url().optional().nullable(),
});
