import { z } from "zod";

export const updateUserRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

export const updateUserActiveSchema = z.object({
  isActive: z.boolean(),
});

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().optional(),
  role: z.enum(["user", "admin"]).optional(),
  accountStatus: z.enum(["active", "suspended", "banned"]).optional(),
  q: z.string().trim().optional(),
});

export const suspendUserSchema = z.object({
  reason: z.string().trim().max(300).optional().default(""),
  until: z.coerce.date().optional().nullable(),
});

export const banUserSchema = z.object({
  reason: z.string().trim().max(300).optional().default(""),
});
