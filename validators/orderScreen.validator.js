import { z } from "zod";
import { ORDER_SCREEN_MODE } from "@/config/constants";

export const orderScreenLoginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export const orderScreenSettingsSchema = z.object({
  // Only present when Admin wants to CHANGE it -- omit to leave as-is.
  newPassword: z.string().trim().min(4).max(100).optional(),
  mode: z.enum(Object.values(ORDER_SCREEN_MODE)).optional(),
});
