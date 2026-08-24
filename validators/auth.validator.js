import { z } from "zod";
import { emailSchema, passwordSchema } from "@/validators/common.validator";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
  // Required -- no OTP/SMS verification, just basic format validation.
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20)
    .regex(/^[0-9+\-() ]+$/, "Enter a valid phone number"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  avatar: z.string().url().optional().nullable(),
});

export const addAddressSchema = z.object({
  label: z.string().trim().max(30).optional(),
  line1: z.string().trim().min(1, "Address line 1 is required"),
  line2: z.string().trim().max(120).optional(),
  city: z.string().trim().min(1, "City is required"),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(20).optional(),
  isDefault: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});
