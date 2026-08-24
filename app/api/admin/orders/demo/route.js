import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateBody } from "@/middleware/validate.middleware";
import { settingsRepository } from "@/repositories/settings.repository";
import { orderRepository } from "@/repositories/order.repository";
import { userRepository } from "@/repositories/user.repository";
import { inventoryService } from "@/services/inventory.service";
import { clubService } from "@/services/club.service";
import { generateOrderNumber } from "@/utils/generateOrderNumber";
import { ORDER_STATUS, PAYMENT_STATUS, NOTIFICATION_TYPE } from "@/config/constants";
import { logAdminAction } from "@/lib/auditLog";
import { apiCreated } from "@/lib/apiResponse";
import { z } from "zod";

async function createUniqueOrderNumber() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateOrderNumber();
    const exists = await orderRepository.findByOrderNumber(candidate);
    if (!exists) return candidate;
  }
  throw new Error("Could not generate unique order number");
}

const demoOrderSchema = z.object({
  userId: z.string().min(1, "User ID required"),
  items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number().int().positive(),
      unitPrice: z.number().positive(),
      layers: z.array(z.object({ layer: z.number(), item: z.string() })).optional(),
      use: z.array(z.record(z.number())).optional(),
    })
  ),
  notes: z.string().max(300).optional(),
});

/**
 * POST /api/admin/orders/demo
 * Admin-only. Create a demo order without requiring payment or a shopping cart.
 * Used for testing/demonstration. Inventory is deducted if management is enabled.
 * The order is marked as PAID immediately.
 */
export const POST = withErrorHandler(async (request) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);

  // Check if Demo Order Mode is enabled
  const settings = await settingsRepository.getSingleton();
  if (!settings.orderDemoMode) {
    throw new Error("Demo Order Mode is not enabled");
  }

  const { userId, items, notes } = await validateBody(request, demoOrderSchema);

  const user = await userRepository.findById(userId);
  if (!user) throw new Error("User not found");

  // Compute summary (no discount for demo orders)
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxAmount = Math.round(subtotal * settings.taxRate * 100) / (100 * 100);
  const deliveryFee = 0; // No delivery for demo
  const total = subtotal + taxAmount + deliveryFee;

  const orderNumber = await createUniqueOrderNumber();

  const order = await orderRepository.create({
    orderNumber,
    user: userId,
    items: items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      layers: item.layers,
      lineTotal: Math.round(item.unitPrice * item.quantity * 100) / 100,
      use: item.use,
    })),
    subtotal,
    discountAmount: 0,
    deliveryFee,
    taxAmount,
    total,
    shippingAddress: null,
    paymentProvider: "demo",
    notes: notes || "Demo order created by admin",
    statusHistory: [
      { status: ORDER_STATUS.PENDING, at: new Date(), note: "Demo order created by admin" },
      { status: ORDER_STATUS.PAID, at: new Date(), note: "Marked paid (demo, no real payment)" },
    ],
    paymentStatus: PAYMENT_STATUS.PAID,
    status: ORDER_STATUS.PAID,
  });

  // Deduct inventory if enabled
  await inventoryService.deductByUseIfEnabled({
    orderItems: items,
    enabled: settings.inventoryManagementEnabled,
  });

  // Grant Club access (same as real orders)
  await clubService.grantAccessForOrder(userId, order._id);

  await logAdminAction(request, admin, {
    action: "order.demo.created",
    targetType: "Order",
    targetId: order._id,
    metadata: { orderNumber, userId, total },
  });

  return apiCreated(order, "Demo order created successfully");
});
