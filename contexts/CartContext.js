"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/contexts/AuthContext";

const CartContext = createContext(undefined);

// Maps a server cart item (Cart model shape: kind/product/name/image/
// unitPrice/quantity/layers) into the display shape the UI already expects
// (id/name/price as a formatted string/image/quantity/layers), so
// Basket.js and the payment page don't need a full rewrite.
function toDisplayItem(item) {
  return {
    id: item._id,
    kind: item.kind,
    productId: item.product,
    name: item.name,
    price: `$${Number(item.unitPrice).toLocaleString("en-US")}`,
    unitPrice: item.unitPrice,
    image: item.image,
    quantity: item.quantity,
    layers: item.layers,
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState([]);
  const [isBasketOpen, setIsBasketOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // The cart lives on the server (so checkout — which reads the same
  // server-side Cart — always sees exactly what the customer sees here).
  // Fetch it whenever the person is authenticated; clear it on logout.
  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setCart([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await api.get("/api/cart");
      setCart(res.data.cart.items.map(toDisplayItem));
    } catch {
      // Not fatal — basket just appears empty until the next successful fetch.
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Adds a real menu product (by its MongoDB _id) to the server cart.
  const addToCart = useCallback(
    async (product, quantity = 1) => {
      const res = await api.post("/api/cart", {
        kind: "product",
        productId: product.id,
        quantity,
      });
      setCart(res.data.cart.items.map(toDisplayItem));
    },
    []
  );

  const removeFromCart = useCallback(async (itemId) => {
    const res = await api.delete(`/api/cart/${itemId}`);
    setCart(res.data.cart.items.map(toDisplayItem));
  }, []);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    const res = await api.patch(`/api/cart/${itemId}`, { quantity });
    setCart(res.data.cart.items.map(toDisplayItem));
  }, []);

  const clearCart = useCallback(async () => {
    await api.delete("/api/cart");
    setCart([]);
  }, []);

  const openBasket = useCallback(() => setIsBasketOpen(true), []);
  const closeBasket = useCallback(() => setIsBasketOpen(false), []);

  // Adds a custom-built layered drink (from the Making page) to the
  // server cart. Returns true/false like before so the caller can react.
  const handleMakingFinish = useCallback(async (layers) => {
    if (!layers || layers.length === 0) return false;

    const layersSummary = [...layers]
      .sort((a, b) => a.layer - b.layer)
      .map((l) => `L${l.layer}: ${l.item}`)
      .join(" | ");

    try {
      const res = await api.post("/api/cart", {
        kind: "custom",
        name: `Custom Drink - ${layersSummary}`,
        layers: layers.map((l) => ({ layer: l.layer, item: l.item, price: l.price })),
        quantity: 1,
      });
      setCart(res.data.cart.items.map(toDisplayItem));
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = {
    cart,
    isBasketOpen,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    openBasket,
    closeBasket,
    handleMakingFinish,
    refreshCart: refresh,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (ctx === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
