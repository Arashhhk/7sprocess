function money(n, currency) {
  return `${currency === "USD" ? "$" : currency + " "}${Number(n || 0).toFixed(2)}`;
}

/**
 * Standard point-of-sale receipt layout for a single order: store name,
 * order number, timestamp, itemized list (full layer breakdown per item),
 * subtotal/tax/delivery/total, and customer name/phone. Rendered off-screen
 * at all times (see .receipt-print-only in globals.css) -- only the print
 * stylesheet reveals it, formatted for 58/80mm thermal paper.
 */
export default function ReceiptPrintTemplate({ order, storeName, currency }) {
  if (!order) return null;

  return (
    <div className="receipt-print-only">
      <div style={{ textAlign: "center", marginBottom: 6 }}>
        <div style={{ fontWeight: "bold", fontSize: 14 }}>{storeName || "Moon Coffee"}</div>
        <div>Order #{order.orderNumber}</div>
        <div>{new Date(order.createdAt).toLocaleString()}</div>
      </div>
      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />
      {order.items.map((item, i) => (
        <div key={i} style={{ marginBottom: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>
              {item.quantity} x {item.name}
            </span>
            <span>{money(item.lineTotal, currency)}</span>
          </div>
          {item.layers?.length > 0 && (
            <div style={{ paddingLeft: 8 }}>
              {[...item.layers]
                .sort((a, b) => a.layer - b.layer)
                .map((l, j) => (
                  <div key={j}>
                    #{l.layer} {l.item}
                  </div>
                ))}
            </div>
          )}
        </div>
      ))}
      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Subtotal</span>
        <span>{money(order.subtotal, currency)}</span>
      </div>
      {order.discountAmount > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Discount</span>
          <span>-{money(order.discountAmount, currency)}</span>
        </div>
      )}
      {order.deliveryFee > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Delivery</span>
          <span>{money(order.deliveryFee, currency)}</span>
        </div>
      )}
      {order.taxAmount > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Tax</span>
          <span>{money(order.taxAmount, currency)}</span>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", marginTop: 2 }}>
        <span>TOTAL</span>
        <span>{money(order.total, currency)}</span>
      </div>
      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />
      <div>{order.user?.name || "Customer"}</div>
      <div>{order.user?.phone || order.shippingAddress?.phone || ""}</div>
      {order.notes && <div style={{ marginTop: 4 }}>Note: {order.notes}</div>}
      <div style={{ textAlign: "center", marginTop: 8 }}>Thank you!</div>
    </div>
  );
}
