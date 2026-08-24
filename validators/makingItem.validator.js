import { z } from "zod";

// imageName: just a short filename, no slashes/extension -- the app
// builds the full "/img/<name>.jpg" path itself.
const imageNameSchema = z
  .string()
  .trim()
  .min(1, "Image name is required")
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/, "Use only letters, numbers, - and _ (no extension, no slashes)");

export const createMakingItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  price: z.coerce.number().min(0, "Price must be positive"),
  imageName: imageNameSchema,
  isAvailable: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().int().optional().default(0),
  // [{ "Espresso": 1, ... }] -- inventory product name -> amount consumed
  // per drink. Required on creation: every Making layer must deduct from
  // at least one real inventory product.
  use: z.array(z.record(z.coerce.number())).min(1, "Select at least one inventory item this layer uses"),
});

export const updateMakingItemSchema = createMakingItemSchema.partial();
