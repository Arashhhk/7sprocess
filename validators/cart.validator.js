import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

const layerSchema = z.object({
  layer: z.coerce.number().int().positive(),
  item: z.string().trim().min(1),
  price: z.coerce.number().min(0),
});

export const addCartItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("product"),
    productId: objectIdSchema,
    quantity: z.coerce.number().int().positive().default(1),
  }),
  z.object({
    kind: z.literal("custom"),
    name: z.string().trim().optional(),
    layers: z.array(layerSchema).min(1, "At least one layer is required"),
    quantity: z.coerce.number().int().positive().default(1),
  }),
]);

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(1, "Coupon code is required"),
});
