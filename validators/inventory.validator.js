import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

export const restockSchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce.number().int().positive("Quantity must be positive"),
  unitCost: z.coerce.number().min(0).optional().default(0),
  note: z.string().trim().max(300).optional().default(""),
});

export const stockWriteOffSchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce.number().int().positive("Quantity must be positive"),
  note: z.string().trim().max(300).optional().default(""),
});

export const stockAdjustmentSchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce.number().int().refine((v) => v !== 0, "Quantity cannot be zero"),
  note: z.string().trim().max(300).optional().default(""),
});

export const inventoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  product: objectIdSchema.optional(),
  type: z.enum(["restock", "sale", "damaged", "wasted", "adjustment"]).optional(),
});
