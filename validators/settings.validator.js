import { z } from "zod";

export const updateSettingsSchema = z.object({
  storeName: z.string().trim().min(1).max(80).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  deliveryFee: z.coerce.number().min(0).optional(),
  freeDeliveryThreshold: z.coerce.number().min(0).optional().nullable(),
  chatExpiryMinutes: z.coerce.number().int().positive().optional(),
  clubJoinDurationMinutes: z.coerce.number().int().positive().optional(),
  clubDemoMode: z.boolean().optional(),
  orderDemoMode: z.boolean().optional(),
  inventoryManagementEnabled: z.boolean().optional(),
  adminDemoMode: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
  contactPhone: z.string().trim().max(20).optional(),
  socialLinks: z
    .object({
      instagram: z.string().trim().optional(),
      telegram: z.string().trim().optional(),
      whatsapp: z.string().trim().optional(),
    })
    .partial()
    .optional(),
});
