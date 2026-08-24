import mongoose from "mongoose";

/**
 * A raw ingredient/material tracked purely for stock purposes -- e.g.
 * "Milk", "Espresso beans", "Vanilla syrup". Deliberately its own
 * collection, separate from Product (real, sellable Menu items) and
 * MakingItem (custom-drink layer options): this is what a Menu product's
 * or Making item's `use` array actually points at.
 *
 * No price, no category, no images -- it's never sold or displayed
 * directly, only consumed.
 */
const inventoryItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, unique: true },
    stock: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const InventoryItem = mongoose.models.InventoryItem || mongoose.model("InventoryItem", inventoryItemSchema);
