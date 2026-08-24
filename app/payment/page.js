"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";

export default function PaymentPage() {
  const router = useRouter();
  const { cart, refreshCart } = useCart();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState("cod"); // "cod" or "stripe"
  const [isProcessing, setIsProcessing] = useState(false);
  // One idempotency key per visit to this page (one checkout attempt),
  // reused across retries/re-clicks of "Pay" so a double-click or a
  // caught network error can never create two orders.
  const idempotencyKeyRef = useRef(null);
  useEffect(() => {
    idempotencyKeyRef.current = crypto.randomUUID();
  }, []);

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-white text-2xl tit mb-2">Cart is empty</h1>
          <p className="text-zinc-400 mb-6">Start by adding items to your cart</p>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase"
          >
            Back to menu
          </button>
        </div>
      </div>
    );
  }

  const parsePrice = (price) => {
    if (typeof price === "number") return price;
    if (typeof price === "string") {
      const numeric = parseFloat(price.replace(/[^0-9.]/g, ""));
      return Number.isNaN(numeric) ? 0 : numeric;
    }
    return 0;
  };

  const subtotal = cart.reduce((sum, item) => sum + parsePrice(item.price) * (item.quantity || 1), 0);
  const tax = Math.round(subtotal * 0.1 * 100) / 100;
  const total = subtotal + tax;

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      const savedAddress = (user?.addresses || []).find((a) => a.isDefault) || user?.addresses?.[0];
      // Call checkout API
      const res = await api.post("/api/checkout", {
        shippingAddress: savedAddress
          ? {
              label: savedAddress.label || "Home",
              line1: savedAddress.line1,
              line2: savedAddress.line2 || "",
              city: savedAddress.city,
              postalCode: savedAddress.postalCode || "",
              phone: savedAddress.phone || user?.phone || "",
            }
          : {
              label: "Home",
              line1: "In-store pickup",
              city: "—",
              phone: user?.phone || "",
            },
        paymentProvider: paymentMethod,
        idempotencyKey: idempotencyKeyRef.current,
      });

      showToast({
        title: "Payment successful!",
        description: `Order #${res.data.orderNumber} placed`,
        tone: "success",
      });

      await refreshCart();
      // Auto-redirect to Club page (with just-granted access)
      router.push("/club");
    } catch (error) {
      if (error.status === 401) {
        await logout();
        showToast({
          title: "Your session expired",
          description: "Please sign in again to complete your order — your cart is still here.",
          tone: "error",
        });
      } else {
        showToast({
          title: "Payment failed",
          description: error.message,
          tone: "error",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0c0c] py-8 px-4">
      <div className="max-w-lg mx-auto">
        <h1 className="text-white text-2xl tit mb-6">Checkout</h1>

        {/* Order Summary */}
        <div className="bg-zinc-900/60 rounded-2xl border border-white/10 p-6 mb-6">
          <h2 className="text-[#d4b38a] text-sm tit uppercase mb-4">Order Summary</h2>
          <div className="space-y-2 mb-4">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-zinc-300">
                  {item.name} x{item.quantity || 1}
                </span>
                <span className="text-white">{item.price}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-3">
            <div className="flex justify-between text-xs text-zinc-400 mb-2">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-400 mb-3">
              <span>Tax (10%)</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg text-[#d4b38a] tit">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="bg-zinc-900/60 rounded-2xl border border-white/10 p-6 mb-6">
          <h2 className="text-[#d4b38a] text-sm tit uppercase mb-4">Payment Method</h2>

          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors" style={{borderColor: paymentMethod === "cod" ? "#d4b38a" : "rgba(255,255,255,0.1)"}}>
              <input
                type="radio"
                name="payment"
                value="cod"
                checked={paymentMethod === "cod"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-4 h-4"
              />
              <div>
                <p className="text-white text-sm tit">Cash on Delivery</p>
                <p className="text-xs text-zinc-400">Pay when your order arrives</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors" style={{borderColor: paymentMethod === "stripe" ? "#d4b38a" : "rgba(255,255,255,0.1)"}}>
              <input
                type="radio"
                name="payment"
                value="stripe"
                checked={paymentMethod === "stripe"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-4 h-4"
              />
              <div>
                <p className="text-white text-sm tit">Credit/Debit Card</p>
                <p className="text-xs text-zinc-400">Powered by Stripe</p>
              </div>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={handlePayment}
            disabled={isProcessing}
            className="w-full py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-sm tit uppercase tracking-wider disabled:opacity-60"
          >
            {isProcessing ? "Processing..." : `Pay $${total.toFixed(2)}`}
          </button>

          <button
            onClick={() => router.push("/")}
            disabled={isProcessing}
            className="w-full py-2 rounded-full border border-white/20 text-white text-sm tit uppercase tracking-wider hover:bg-white/5 disabled:opacity-60"
          >
            Back to menu
          </button>
        </div>
      </div>
    </div>
  );
}
