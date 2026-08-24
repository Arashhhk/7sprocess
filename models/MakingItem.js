import mongoose from "mongoose";

/**
 * A pickable layer/ingredient for the custom drink builder ("Making").
 * Deliberately a SEPARATE collection from Product: Making has its own
 * items and prices that have nothing to do with the regular Menu (e.g.
 * "Extra shot", "Oat milk", "Caramel drizzle" at Making-specific prices),
 * so it must not be tied to or limited by what's on the Menu.
 */
const makingItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
    // Just the filename (no folder, no extension) -- every image lives at
    // /public/img/<name>.jpg (same convention as Menu products), so the
    // admin only ever types a short name and the app builds the full path.
    imageName: { type: String, required: true, trim: true },
    isAvailable: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 },
    // Which real Product(s) this layer consumes as raw stock, and how
    // much of each per drink -- same shape inventoryService.deductByUseIfEnabled
    // already expects from Product-based order items: an array of
    // single-key objects, { <productName>: <amountPerDrink> }. Optional
    // and defaults to [] so existing Making items created before this
    // field existed remain perfectly valid with simply "no known
    // ingredient mapping" rather than a broken/invalid document.
    use: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

makingItemSchema.index({ isAvailable: 1, displayOrder: 1 });

export const MakingItem = mongoose.models.MakingItem || mongoose.model("MakingItem", makingItemSchema);
