import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, trim: true, default: "" },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    images: { type: [String], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true, index: true },
    // Which raw InventoryItem(s) this Menu product consumes when sold,
    // and how much of each -- e.g. a "Latte" consuming { Coffee: 1, Milk: 1 }.
    // Same shape/consumer as MakingItem.use: an array of single-key
    // { inventoryItemName: amountPerUnit } objects, read by
    // inventoryService.deductByUseIfEnabled at checkout. Required to have
    // at least one entry on creation -- see
    // validators/product.validator.js#createProductSchema.
    use: { type: [mongoose.Schema.Types.Mixed], default: [] },
    tags: { type: [String], default: [], index: true },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ category: 1, isAvailable: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });

export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
