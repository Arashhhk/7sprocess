import mongoose from "mongoose";

export const INVENTORY_TRANSACTION_TYPE = Object.freeze({
  RESTOCK: "restock",
  SALE: "sale",
  DAMAGED: "damaged",
  WASTED: "wasted",
  ADJUSTMENT: "adjustment",
});

const inventoryTransactionSchema = new mongoose.Schema(
  {
    // Exactly one of these two is set, never both -- product for
    // finished-goods stock (a Menu item sold directly), inventoryItem for
    // raw-ingredient stock (consumed via a `use` mapping).
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null, index: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: "InventoryItem", default: null, index: true },
    type: { type: String, enum: Object.values(INVENTORY_TRANSACTION_TYPE), required: true, index: true },
    // Positive for stock entering (restock, positive adjustment), negative
    // for stock leaving (sale, damaged, wasted, negative adjustment).
    quantity: { type: Number, required: true },
    unitCost: { type: Number, default: 0, min: 0 }, // cost basis at time of restock, for inventory value
    note: { type: String, trim: true, default: "" },
    relatedOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    stockAfter: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

inventoryTransactionSchema.index({ product: 1, createdAt: -1 });
inventoryTransactionSchema.index({ inventoryItem: 1, createdAt: -1 });
inventoryTransactionSchema.index({ type: 1, createdAt: -1 });

export const InventoryTransaction =
  mongoose.models.InventoryTransaction ||
  mongoose.model("InventoryTransaction", inventoryTransactionSchema);
