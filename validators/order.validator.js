import { z } from "zod";

const shippingAddressSchema = z.object({
  label: z.string().trim().max(30).optional().default("Home"),
  line1: z.string().trim().min(1, "Address line 1 is required"),
  line2: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(1, "City is required"),
  postalCode: z.string().trim().max(20).optional().default(""),
  phone: z.string().trim().max(20).optional().default(""),
});

export const checkoutSchema = z.object({
  shippingAddress: shippingAddressSchema,
  couponCode: z.string().trim().optional(),
  paymentProvider: z.enum(["cod", "stripe", "demo"]).optional().default("cod"),
  notes: z.string().trim().max(500).optional().default(""),
  // Client-generated (e.g. crypto.randomUUID()), stable across retries of
  // the SAME attempt -- see services/order.service.js#checkout(). Optional
  // for backward compatibility with any caller that doesn't send one; a
  // missing key just means that specific request has no replay protection
  // of its own (the cart-level lock still protects against true concurrency).
  idempotencyKey: z.string().trim().min(1).max(100).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "paid",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ]),
  note: z.string().trim().max(300).optional(),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().optional(),
  status: z
    .enum(["pending", "paid", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"])
    .optional(),
  paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  q: z.string().trim().optional(),
});
