"use client";

import { useEffect, useState } from "react";
import { useOrderScreen } from "@/hooks/useOrderScreen";
import OrderCard from "@/components/orderScreen/OrderCard";
import ReceiptPrintTemplate from "@/components/orderScreen/ReceiptPrintTemplate";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";

function PasswordGate({ onSubmit, error }) {
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSubmit(password);
    setIsSubmitting(false);
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center px-8 bg-[#0c0c0c]">
      <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] ni mb-1">Moon Coffee</p>
      <h1 className="tit text-white text-2xl mb-6">Order Screen</h1>
      <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-3">
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          className="w-full bg-zinc-900/60 border border-white/10 rounded-full px-5 py-3 text-sm text-white text-center outline-none focus:border-[#d4b38a]/50"
        />
        {error && <p className="text-red-400 text-xs text-center">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting || !password}
          className="w-full py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider disabled:opacity-60"
        >
          {isSubmitting ? "Checking..." : "Unlock"}
        </button>
      </form>
    </div>
  );
}

export default function OrderScreenPage() {
  const {
    isUnlocked,
    queue,
    storeName,
    currency,
    mode,
    isLoading,
    error,
    loginError,
    login,
    logout,
    markReady,
    markDelivered,
    refresh,
    newlyArrived,
    clearNewlyArrived,
  } = useOrderScreen();

  // Auto-print a fresh order the moment it arrives, when Printer or Both
  // mode is active. If there's no printer connected, window.print() still
  // just opens/no-ops harmlessly -- it never throws, so a placed order is
  // never blocked or errors out because printing failed.
  useEffect(() => {
    if (!newlyArrived) return;
    if (mode === "printer" || mode === "both") {
      const timer = setTimeout(() => {
        try {
          window.print();
        } catch {
          // Intentionally silent -- see comment above.
        }
        clearNewlyArrived();
      }, 300); // let the receipt template render into the DOM first
      return () => clearTimeout(timer);
    }
    clearNewlyArrived();
  }, [newlyArrived, mode, clearNewlyArrived]);

  if (isUnlocked === null || isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0c0c0c]">
        <span className="w-8 h-8 rounded-full border-2 border-[#d4b38a] border-t-transparent spin-slow" />
      </div>
    );
  }

  if (!isUnlocked) {
    return <PasswordGate onSubmit={login} error={loginError} />;
  }

  return (
    <div className="min-h-screen bg-[#0c0c0c] pb-10">
      <ReceiptPrintTemplate order={newlyArrived} storeName={storeName} currency={currency} />

      <header className="flex items-center justify-between px-5 pt-6 pb-4">
        <div>
          <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] ni">{storeName || "Moon Coffee"}</p>
          <h1 className="tit text-white text-xl">Order Screen</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-zinc-500 text-[10px] uppercase tracking-wider">
            {mode === "screen" ? "Screen only" : mode === "printer" ? "Printer only" : "Screen + Printer"}
          </span>
          <button onClick={logout} className="text-zinc-500 text-xs hover:text-white transition-colors">
            Lock
          </button>
        </div>
      </header>

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : queue.length === 0 ? (
        <EmptyState title="Queue is empty" description="New orders will show up here automatically." />
      ) : (
        <div className="px-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {queue.map((order) => (
            <OrderCard key={order._id} order={order} onReady={markReady} onDelivered={markDelivered} />
          ))}
        </div>
      )}
    </div>
  );
}
