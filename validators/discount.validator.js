import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

const discountBaseSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(120),
    type: z.enum(["percentage", "fixed"]),
    value: z.coerce.number().positive("Value must be positive"),
    scope: z.enum(["product", "category"]),
    product: objectIdSchema.optional(),
    category: objectIdSchema.optional(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.endsAt > data.startsAt, {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  })
  .refine((data) => (data.scope === "product" ? !!data.product : !!data.category), {
    message: "product is required when scope is 'product' (or category when scope is 'category')",
    path: ["product"],
  });

export const createDiscountSchema = discountBaseSchema;

// Updates skip the cross-field refinements (partial updates may only touch
// one field); the service re-validates scope/product/category consistency
// against the merged document before saving.
export const updateDiscountSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  type: z.enum(["percentage", "fixed"]).optional(),
  value: z.coerce.number().positive().optional(),
  scope: z.enum(["product", "category"]).optional(),
  product: objectIdSchema.optional(),
  category: objectIdSchema.optional(),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  isActive: z.boolean().optional(),
});
