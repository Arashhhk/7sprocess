import { z } from "zod";

export const createCategorySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(60),
  description: z.string().trim().max(500).optional().default(""),
  image: z.string().optional().nullable(),
  order: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();
