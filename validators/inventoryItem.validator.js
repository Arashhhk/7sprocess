import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

export const createInventoryItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  initialStock: z.coerce.number().min(0).optional().default(0),
});

export const inventoryItemRestockSchema = z.object({
  inventoryItemId: objectIdSchema,
  quantity: z.coerce.number().positive("Quantity must be positive"),
  note: z.string().trim().max(300).optional().default(""),
});

export const inventoryItemWriteOffSchema = z.object({
  inventoryItemId: objectIdSchema,
  quantity: z.coerce.number().positive("Quantity must be positive"),
  note: z.string().trim().max(300).optional().default(""),
});

export const inventoryItemAdjustmentSchema = z.object({
  inventoryItemId: objectIdSchema,
  quantity: z.coerce.number().refine((v) => v !== 0, "Quantity cannot be zero"),
  note: z.string().trim().max(300).optional().default(""),
});
