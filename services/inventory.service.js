import { AppError } from "@/lib/apiError";
import { inventoryRepository } from "@/repositories/inventory.repository";
import { productRepository } from "@/repositories/product.repository";
import { inventoryItemRepository } from "@/repositories/inventoryItem.repository";
import { Product } from "@/models/Product";
import { InventoryItem } from "@/models/InventoryItem";
import { INVENTORY_TRANSACTION_TYPE } from "@/models/InventoryTransaction";
import { logger } from "@/lib/logger";

// ---- Finished-goods (Product) stock changes ----
// A Product's own `stock` -- ready-made units of a sellable Menu item.

async function applyStockChange(productId, delta, extraUpdate = {}) {
  const product = await productRepository.findById(productId);
  if (!product) throw AppError.notFound("Product not found");

  const nextStock = product.stock + delta;
  if (nextStock < 0) {
    throw AppError.badRequest(
      `This would take stock negative (current: ${product.stock}, change: ${delta})`
    );
  }

  return productRepository.updateById(productId, { stock: nextStock, ...extraUpdate });
}

// ---- Raw-ingredient (InventoryItem) stock changes ----
// What a Menu product's or Making item's `use` mapping actually consumes.

async function applyInventoryItemStockChange(inventoryItemId, delta) {
  const item = await inventoryItemRepository.findById(inventoryItemId);
  if (!item) throw AppError.notFound("Inventory item not found");

  const nextStock = item.stock + delta;
  if (nextStock < 0) {
    throw AppError.badRequest(
      `This would take stock negative (current: ${item.stock}, change: ${delta})`
    );
  }

  return inventoryItemRepository.updateById(inventoryItemId, { stock: nextStock });
}

export const inventoryService = {
  // ==================================================================
  // Finished-goods (Product) ledger -- unchanged from before InventoryItem existed
  // ==================================================================

  async recordRestock({ productId, quantity, unitCost, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Restock quantity must be positive");
    const product = await applyStockChange(productId, quantity);

    return inventoryRepository.create({
      product: productId,
      type: INVENTORY_TRANSACTION_TYPE.RESTOCK,
      quantity,
      unitCost: unitCost || 0,
      note,
      performedBy: adminId,
      stockAfter: product.stock,
    });
  },

  async recordDamaged({ productId, quantity, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Quantity must be positive");
    const product = await applyStockChange(productId, -quantity);

    return inventoryRepository.create({
      product: productId,
      type: INVENTORY_TRANSACTION_TYPE.DAMAGED,
      quantity: -quantity,
      note,
      performedBy: adminId,
      stockAfter: product.stock,
    });
  },

  async recordWasted({ productId, quantity, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Quantity must be positive");
    const product = await applyStockChange(productId, -quantity);

    return inventoryRepository.create({
      product: productId,
      type: INVENTORY_TRANSACTION_TYPE.WASTED,
      quantity: -quantity,
      note,
      performedBy: adminId,
      stockAfter: product.stock,
    });
  },

  async recordAdjustment({ productId, quantity, note, adminId }) {
    if (quantity === 0) throw AppError.badRequest("Adjustment quantity cannot be zero");
    const product = await applyStockChange(productId, quantity);

    return inventoryRepository.create({
      product: productId,
      type: INVENTORY_TRANSACTION_TYPE.ADJUSTMENT,
      quantity,
      note,
      performedBy: adminId,
      stockAfter: product.stock,
    });
  },


  async listTransactions({ page, limit, skip, filter = {} }) {
    const { items, total } = await inventoryRepository.list({ skip, limit, filter });
    return { items, total, page, limit };
  },

  async listForProduct(productId, { page, limit, skip }) {
    const { items, total } = await inventoryRepository.listByProduct({ productId, skip, limit });
    return { items, total, page, limit };
  },

  /**
   * Full inventory summary: total value on hand, totals in/out by type,
   * and low-stock / out-of-stock product lists.
   */
  async getSummary({ since } = {}) {
    const [totalsByType, valueAgg, lowStock, outOfStock] = await Promise.all([
      inventoryRepository.totalsByType({ since }),
      Product.aggregate([
        { $group: { _id: null, totalValue: { $sum: { $multiply: ["$price", "$stock"] } } } },
      ]),
      productRepository.lowStock(5, 50),
      productRepository.countByFilter({ stock: 0 }),
    ]);

    return {
      totalInventoryValue: valueAgg[0]?.totalValue ?? 0,
      restocked: totalsByType.restock?.totalQuantity ?? 0,
      sold: totalsByType.sale?.totalQuantity ?? 0,
      damaged: totalsByType.damaged?.totalQuantity ?? 0,
      wasted: totalsByType.wasted?.totalQuantity ?? 0,
      adjusted: totalsByType.adjustment?.totalQuantity ?? 0,
      lowStockCount: lowStock.length,
      lowStockProducts: lowStock,
      outOfStockCount: outOfStock,
    };
  },

  // ==================================================================
  // Raw-ingredient (InventoryItem) ledger -- what Menu/Making `use` maps to
  // ==================================================================

  /**
   * Creates a brand-new raw ingredient from Admin > Inventory: just a
   * name and a starting quantity. Its own collection now (InventoryItem),
   * completely separate from Product (real, sellable Menu items) and
   * MakingItem -- nothing here can ever accidentally show up on the Menu
   * or be picked as a "layer", since it's simply a different model.
   *
   * The initial quantity is recorded through the exact same restock
   * ledger used for every later adjustment, so its stock history starts
   * with a real, visible transaction from day one.
   */
  async createInventoryItem({ name, initialStock, adminId }) {
    const item = await inventoryItemRepository.create({ name, stock: 0 });

    if (initialStock > 0) {
      await inventoryService.restockInventoryItem({
        inventoryItemId: item._id,
        quantity: initialStock,
        note: "Initial quantity on creation",
        adminId,
      });
    }

    return inventoryItemRepository.findById(item._id);
  },

  async deleteInventoryItem(inventoryItemId) {
    const item = await inventoryItemRepository.findById(inventoryItemId);
    if (!item) throw AppError.notFound("Inventory item not found");
    await inventoryItemRepository.deleteById(inventoryItemId);
  },

  async restockInventoryItem({ inventoryItemId, quantity, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Restock quantity must be positive");
    const item = await applyInventoryItemStockChange(inventoryItemId, quantity);

    return inventoryRepository.create({
      inventoryItem: inventoryItemId,
      type: INVENTORY_TRANSACTION_TYPE.RESTOCK,
      quantity,
      note,
      performedBy: adminId,
      stockAfter: item.stock,
    });
  },

  async recordInventoryItemDamaged({ inventoryItemId, quantity, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Quantity must be positive");
    const item = await applyInventoryItemStockChange(inventoryItemId, -quantity);

    return inventoryRepository.create({
      inventoryItem: inventoryItemId,
      type: INVENTORY_TRANSACTION_TYPE.DAMAGED,
      quantity: -quantity,
      note,
      performedBy: adminId,
      stockAfter: item.stock,
    });
  },

  async recordInventoryItemWasted({ inventoryItemId, quantity, note, adminId }) {
    if (quantity <= 0) throw AppError.badRequest("Quantity must be positive");
    const item = await applyInventoryItemStockChange(inventoryItemId, -quantity);

    return inventoryRepository.create({
      inventoryItem: inventoryItemId,
      type: INVENTORY_TRANSACTION_TYPE.WASTED,
      quantity: -quantity,
      note,
      performedBy: adminId,
      stockAfter: item.stock,
    });
  },

  async recordInventoryItemAdjustment({ inventoryItemId, quantity, note, adminId }) {
    if (quantity === 0) throw AppError.badRequest("Adjustment quantity cannot be zero");
    const item = await applyInventoryItemStockChange(inventoryItemId, quantity);

    return inventoryRepository.create({
      inventoryItem: inventoryItemId,
      type: INVENTORY_TRANSACTION_TYPE.ADJUSTMENT,
      quantity,
      note,
      performedBy: adminId,
      stockAfter: item.stock,
    });
  },

  async listForInventoryItem(inventoryItemId, { page, limit, skip }) {
    const { items, total } = await inventoryRepository.listByInventoryItem({ inventoryItemId, skip, limit });
    return { items, total, page, limit };
  },

  // ==================================================================
  // `use` deduction/reversal -- Menu products and Making layers alike
  // consume raw InventoryItems, resolved by name.
  // ==================================================================

  /**
   * Deduct inventory based on order items' `use` arrays (ingredients/materials).
   * Called from checkout after payment is confirmed (real or demo).
   * Each item's `use` is an array like [{coffee: 10}, {milk: 5}] — multiply
   * by quantity and deduct from the matching InventoryItem.
   *
   * Only runs if inventoryManagementEnabled is true (admin-controlled).
   * Never blocks checkout if deduction fails — order is already placed.
   */
  async deductByUseIfEnabled({ orderItems, enabled }) {
    if (!enabled) return;

    for (const orderItem of orderItems) {
      if (!orderItem.use || !Array.isArray(orderItem.use)) continue;

      for (const useEntry of orderItem.use) {
        // Each entry in `use` is like { coffee: 10 } — key is ingredient name.
        for (const [ingredientName, amountPer] of Object.entries(useEntry)) {
          const totalAmount = amountPer * orderItem.quantity;
          try {
            const item = await inventoryItemRepository.findByName(ingredientName);
            if (!item) {
              logger.warn("Inventory ingredient not found", { ingredientName });
              continue;
            }
            const updated = await applyInventoryItemStockChange(item._id, -totalAmount);
            await inventoryRepository.create({
              inventoryItem: item._id,
              type: INVENTORY_TRANSACTION_TYPE.SALE,
              quantity: -totalAmount,
              note: `Used in order item: ${orderItem.name}`,
              stockAfter: updated.stock,
            });
          } catch (error) {
            // Log but don't throw — order is already placed, don't fail checkout.
            logger.warn("Inventory deduction failed for ingredient", {
              ingredientName,
              error: error.message,
            });
          }
        }
      }
    }
  },

  /**
   * The symmetric reverse of deductByUseIfEnabled -- restocks ingredients
   * consumed by use-mapped items (Menu products or Making custom drinks)
   * when an order is cancelled or refunded. Reads the SAME `use`/`quantity`
   * data that was recorded on the order item at checkout time, so it
   * always restocks exactly what was taken, even if the ingredient's
   * mapping has since changed on the live MakingItem/Product. Same
   * never-block-the-caller error handling as every other inventory
   * operation in this file.
   */
  async reverseByUseIfEnabled({ orderItems, enabled }) {
    if (!enabled) return;

    for (const orderItem of orderItems) {
      if (!orderItem.use || !Array.isArray(orderItem.use)) continue;

      for (const useEntry of orderItem.use) {
        for (const [ingredientName, amountPer] of Object.entries(useEntry)) {
          const totalAmount = amountPer * orderItem.quantity;
          try {
            const item = await inventoryItemRepository.findByName(ingredientName);
            if (!item) {
              logger.warn("Inventory ingredient not found while reversing", { ingredientName });
              continue;
            }
            const updated = await applyInventoryItemStockChange(item._id, totalAmount);
            await inventoryRepository.create({
              inventoryItem: item._id,
              type: INVENTORY_TRANSACTION_TYPE.ADJUSTMENT,
              quantity: totalAmount,
              note: `Restocked from cancelled/refunded order item: ${orderItem.name}`,
              stockAfter: updated.stock,
            });
          } catch (error) {
            logger.warn("Inventory reversal failed for ingredient", {
              ingredientName,
              error: error.message,
            });
          }
        }
      }
    }
  },
};
