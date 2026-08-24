import { z } from "zod";
import { objectIdSchema } from "@/validators/common.validator";

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  price: z.coerce.number().min(0, "Price must be positive"),
  category: objectIdSchema,
  images: z.array(z.string().min(1)).optional().default([]),
  stock: z.coerce.number().int().min(0).optional().default(0),
  isAvailable: z.boolean().optional().default(true),
  // [{ "Coffee": 1, "Milk": 1 }] -- inventory product name -> amount
  // consumed per unit sold. Required on creation: every Menu item must
  // deduct from at least one real inventory product, so a sale always has
  // a traceable stock effect.
  use: z.array(z.record(z.coerce.number())).min(1, "Select at least one inventory item this product uses"),
  tags: z.array(z.string().trim()).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().optional(),
  category: objectIdSchema.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  isAvailable: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  tag: z.string().optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required"),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
