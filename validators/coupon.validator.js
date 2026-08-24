import { z } from "zod";

const couponBaseSchema = z.object({
  code: z.string().trim().min(3, "Code must be at least 3 characters").max(30),
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().positive("Value must be positive"),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  maxDiscountAmount: z.coerce.number().min(0).optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  perUserLimit: z.coerce.number().int().positive().optional().default(1),
  expiresAt: z.coerce.date().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

function refinePercentage(schema) {
  return schema.refine((data) => data.type !== "percentage" || data.value <= 100, {
    message: "Percentage value cannot exceed 100",
    path: ["value"],
  });
}

export const createCouponSchema = refinePercentage(couponBaseSchema);

export const updateCouponSchema = refinePercentage(couponBaseSchema.partial());
