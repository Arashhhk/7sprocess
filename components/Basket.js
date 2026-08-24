"use client";

import { useEffect, useState, useRef } from "react";
import { useCart } from "@/contexts/CartContext";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useRouter } from "next/navigation";

export default function Basket() {
  const { cart, isBasketOpen, closeBasket, removeFromCart, refreshCart } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [demoMode, setDemoMode] = useState(null); // null = loading, true/false = loaded
  // One idempotency key per checkout ATTEMPT: generated fresh each time the
  // basket opens, then reused for every click/retry within that same
  // attempt (double-click, a caught network error, etc. all safely
  // resolve to the same order server-side instead of creating duplicates).
  const idempotencyKeyRef = useRef(null);

  // Load settings to check if Demo Mode is enabled
  useEffect(() => {
    if (!isBasketOpen) return;
    idempotencyKeyRef.current = crypto.randomUUID();
    const loadSettings = async () => {
      try {
        const res = await api.get("/api/admin/settings");
        setDemoMode(res.data.orderDemoMode || false);
      } catch (error) {
        // If settings load fails, assume demo mode disabled (normal payment flow)
        setDemoMode(false);
      }
    };
    loadSettings();
  }, [isBasketOpen]);

  useEffect(() => {
    console.log("Basket cart array:", cart);
  }, [cart]);

  if (!isBasketOpen) return null;

  const parsePrice = (price) => {
    if (typeof price === "number") return price;
    if (typeof price === "string") {
      const numeric = parseFloat(price.replace(/[^0-9.]/g, ""));
      return Number.isNaN(numeric) ? 0 : numeric;
    }
    return 0;
  };

  const totals = cart.reduce(
    (acc, item) => {
      const qty = item.quantity || 1;
      const p = parsePrice(item.price);
      acc.count += qty;
      acc.subtotal += p * qty;
      return acc;
    },
    { count: 0, subtotal: 0 }
  );

  const formattedSubtotal =
    totals.subtotal > 0 ? `$${totals.subtotal.toLocaleString("en-US")}` : "$0";

  const isCustomDrink = (item) => item.kind === "custom";

  const extractLayers = (item) => {
    if (!isCustomDrink(item) || !item.layers) return [];
    return [...item.layers]
      .sort((a, b) => a.layer - b.layer)
      .map((l) => `L${l.layer}: ${l.item}`);
  };

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      showToast({ title: "Sign in first", tone: "error" });
      closeBasket();
      router.push("/");
      return;
    }

    setIsCheckingOut(true);

    try {
      // If Demo Mode is DISABLED → go to payment page (normal flow)
      if (demoMode === false) {
        closeBasket();
        router.push("/payment");
        return;
      }

      // If Demo Mode is ENABLED → checkout directly without payment
      if (demoMode === true) {
        const res = await api.post("/api/checkout", {
          shippingAddress: {
            label: "Home",
            line1: "Demo address",
            city: "Demo city",
            phone: user?.phone || "",
          },
          paymentProvider: "demo",
          idempotencyKey: idempotencyKeyRef.current,
        });

        showToast({
          title: "Order placed!",
          description: `Order #${res.data.orderNumber} created successfully`,
          tone: "success",
        });

        await refreshCart();
        closeBasket();
        // Auto-redirect to Club page (showing the just-granted access)
        router.push("/club");
        return;
      }
    } catch (error) {
      // The automatic refresh-and-retry in apiClient already handles a
      // routine expired access token transparently -- if a 401 still
      // reaches here, the session itself is no longer valid (refresh
      // token also expired/invalid), so a raw "token expired" message
      // isn't actionable. Clear the stale session and tell the person
      // plainly what to do instead.
      if (error.status === 401) {
        await logout();
        showToast({
          title: "Your session expired",
          description: "Please sign in again to complete your order — your basket is still here.",
          tone: "error",
        });
      } else {
        showToast({
          title: "Checkout failed",
          description: error.message,
          tone: "error",
        });
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60">
      <div className="w-full max-h-[80vh] bg-[#0c0c0c] rounded-t-3xl border-t border-[#d4b38a]/40 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex flex-col gap-1">
            <h2 className="text-[#d4b38a] text-lg font-semibold tit">Your Basket</h2>
            <span className="text-xs text-zinc-400 tit">
              {totals.count > 0
                ? `${totals.count} item${totals.count > 1 ? "s" : ""} selected`
                : "No items in basket yet"}
            </span>
          </div>

          <button
            onClick={closeBasket}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 && (
            <div className="h-full flex items-center justify-center text-zinc-500 text-sm tit">
              Basket is empty. Start crafting your drink.
            </div>
          )}

          {cart.map((item) => {
            const custom = isCustomDrink(item);
            const layers = extractLayers(item);

            return (
              <div
                key={item.id}
                className="w-full rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3 flex flex-col gap-2 shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base sm:text-lg text-white tit">
                        {custom ? "Custom Drink" : item.name}
                      </span>
                      {custom && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] tit uppercase tracking-widest">
                          LAYERS
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-sm text-zinc-300 tit">
                      <span className="text-sm sm:text-base">{item.price}</span>
                      {item.quantity > 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                          x{item.quantity}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-xs text-zinc-400 hover:text-red-400 transition-colors tit"
                  >
                    Remove
                  </button>
                </div>

                {custom && layers.length > 0 && (
                  <div className="mt-1 rounded-xl bg-black/30 border border-[#d4b38a]/20 px-3 py-2">
                    <p className="text-[10px] text-zinc-500 mb-1 tit uppercase tracking-[0.2em]">
                      Selected layers
                    </p>
                    <div className="flex flex-col gap-1 text-xs sm:text-sm text-[#d4b38a] tit">
                      {layers.map((layerText, idx) => (
                        <span key={idx}>• {layerText}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-6 pt-3 pb-5 border-t border-white/10 bg-black/40 backdrop-blur-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs sm:text-sm text-zinc-400 tit">Subtotal</span>
            <span className="text-xl text-[#d4b38a] tit">{formattedSubtotal}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isCheckingOut || !isAuthenticated || demoMode === null}
            className={`w-full py-3 rounded-full text-sm tit tracking-widest uppercase transition-colors ${
              cart.length === 0 || !isAuthenticated || demoMode === null
                ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                : "bg-[#d4b38a] text-[#0c0c0c] hover:bg-[#c4a378] disabled:opacity-60"
            }`}
          >
            {isCheckingOut ? "Processing..." : demoMode ? "Complete Order" : "Go to Payment"}
          </button>
          {!isAuthenticated && (
            <p className="text-[10px] text-zinc-400 mt-2 text-center">Sign in to checkout</p>
          )}
          {demoMode === null && (
            <p className="text-[10px] text-zinc-400 mt-2 text-center">Loading...</p>
          )}
        </div>
      </div>
    </div>
  );
}
