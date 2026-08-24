import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

export const createReviewSchema = z.object({
  productId: objectIdSchema,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(""),
});

export const moderateReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export const replyReviewSchema = z.object({
  reply: z.string().trim().min(1, "Reply cannot be empty").max(1000),
});

export const reviewQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});
