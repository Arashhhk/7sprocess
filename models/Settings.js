import mongoose from "mongoose";
import { ORDER_SCREEN_MODE } from "@/config/constants";

const settingsSchema = new mongoose.Schema(
  {
    // A fixed key guarantees there is ever only one settings document.
    key: { type: String, default: "global", unique: true },
    storeName: { type: String, default: "Moon Coffee" },
    currency: { type: String, default: "USD" },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    freeDeliveryThreshold: { type: Number, default: null },
    chatExpiryMinutes: { type: Number, default: 15, min: 1 },
    // How long (minutes) a Club access token stays valid after it's granted
    // (automatically after a successful order, or via Demo Mode). Not
    // hardcoded anywhere -- this is the single source of truth, editable
    // from the Admin Panel ("Club Join Duration").
    clubJoinDurationMinutes: { type: Number, default: 30, min: 1 },
    // When true, any logged-in user can enter the Club without placing a
    // real order -- fake Club access behaves exactly like a real
    // order-granted token. Intended ONLY for demonstrations.
    clubDemoMode: { type: Boolean, default: false },
    // When true, Admin can place orders via the admin panel without requiring
    // actual payment (for testing/demonstration purposes only).
    orderDemoMode: { type: Boolean, default: false },
    // When true, placing an order automatically decrements the Inventory
    // by the amounts in each item's `use` array, multiplied by quantity.
    inventoryManagementEnabled: { type: Boolean, default: false },
    // When true, anyone -- no admin login required -- can VIEW the admin
    // panel (every read/GET endpoint). This is view-only, always: every
    // mutating request (create/update/delete, including anything that
    // would touch the real admin account) still requires a genuine admin
    // session no matter what this flag is set to -- see
    // middleware/admin.middleware.js#requireAdmin. The real admin
    // account itself can never be changed through the panel at all,
    // demo or not; only a direct database edit can do that.
    adminDemoMode: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    contactEmail: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    socialLinks: {
      instagram: { type: String, default: "" },
      telegram: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
    },
    // ---- Order Screen (staff order-fulfillment screen) ----
    // Shared password (bcrypt hash, never stored/returned in plaintext --
    // same hashing utility as user passwords, lib/password.js). Null until
    // Admin sets one for the first time (Order Screen stays locked with no
    // way in until then).
    orderScreenPasswordHash: { type: String, default: null, select: false },
    // Bumped every time the password changes; embedded in every Order
    // Screen session token so changing the password immediately
    // invalidates all previously-issued sessions (see lib/orderScreenAuth.js).
    orderScreenPasswordUpdatedAt: { type: Date, default: null },
    // Which of the two ways a placed order reaches staff is active: the
    // live Order Screen queue, a receipt printer, or both at once.
    // Admin-controlled (Settings -> Order Screen).
    orderScreenMode: { type: String, enum: Object.values(ORDER_SCREEN_MODE), default: ORDER_SCREEN_MODE.SCREEN },
  },
  { timestamps: true }
);

export const Settings = mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
