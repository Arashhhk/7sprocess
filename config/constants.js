export const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
});

export const ORDER_STATUS = Object.freeze({
  PENDING: "pending",
  PAID: "paid",
  PREPARING: "preparing",
  READY: "ready",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
});

// Which statuses show on the Order Screen's live queue: everything
// paid/being made/ready for pickup is "active"; delivered/cancelled leave
// the queue.
export const ORDER_SCREEN_ACTIVE_STATUSES = Object.freeze([
  ORDER_STATUS.PAID,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY,
]);

// How new orders are surfaced to staff (Admin-controlled).
export const ORDER_SCREEN_MODE = Object.freeze({
  SCREEN: "screen",
  PRINTER: "printer",
  BOTH: "both",
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
});

export const PAYMENT_PROVIDERS = Object.freeze({
  COD: "cod",
  STRIPE: "stripe",
  DEMO: "demo",
});

// How a user's temporary Club access token was granted.
export const CLUB_ACCESS_SOURCE = Object.freeze({
  ORDER: "order",
  DEMO: "demo",
});

export const CLUB_REQUEST_STATUS = Object.freeze({
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
});

export const DISCOUNT_TYPE = Object.freeze({
  PERCENTAGE: "percentage",
  FIXED: "fixed",
});

export const COUPON_TYPE = Object.freeze({
  PERCENTAGE: "percentage",
  FIXED: "fixed",
});

export const NOTIFICATION_TYPE = Object.freeze({
  ORDER: "order",
  ORDER_READY: "order_ready",
  CLUB: "club",
  SYSTEM: "system",
  PROMOTION: "promotion",
});

export const TOKEN_TYPE = Object.freeze({
  ACCESS: "access",
  REFRESH: "refresh",
});

export const COOKIE_NAMES = Object.freeze({
  ACCESS_TOKEN: "accessToken",
  REFRESH_TOKEN: "refreshToken",
  ORDER_SCREEN_SESSION: "orderScreenSession",
});

export const PAGINATION_DEFAULTS = Object.freeze({
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
});

export const CHAT_ROOM_MAX_MEMBERS = 2;
