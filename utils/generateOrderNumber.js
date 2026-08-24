/**
 * Generates a human-friendly, sortable order number, e.g. "MC-20260730-4821".
 * Collision risk is negligible (date-scoped + random 4-digit suffix) and is
 * fully mitigated anyway by the unique index on Order.orderNumber plus a
 * retry loop in the order service.
 */
export function generateOrderNumber() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `MC-${datePart}-${randomPart}`;
}
