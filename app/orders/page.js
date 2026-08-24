"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useMyOrders } from "@/hooks/useMyOrders";
import OrderStatusBadge from "@/components/orders/OrderStatusBadge";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

export default function MyOrdersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { orders, isLoading, error, hasMore, loadMore, refresh } = useMyOrders();

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-white tit text-lg mb-2">Sign in to see your orders</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 px-6 py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider"
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0c0c] pb-10">
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-400 hover:text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] font-sans">Moon Coffee</p>
          <h1 className="tit text-white text-xl">My Orders</h1>
        </div>
      </header>

      <div className="px-4 space-y-3">
        {error && <ErrorState message={error} onRetry={refresh} />}

        {!error && isLoading && orders.length === 0 && (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </>
        )}

        {!error && !isLoading && orders.length === 0 && (
          <EmptyState
            title="No orders yet"
            description="Once you place an order, it'll show up here."
            action={
              <button
                onClick={() => router.push("/menu")}
                className="mt-4 px-6 py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider"
              >
                Browse the menu
              </button>
            }
          />
        )}

        {orders.map((order) => (
          <button
            key={order._id}
            onClick={() => router.push(`/orders/${order._id}`)}
            className="w-full text-left rounded-2xl border border-white/10 bg-zinc-900/60 p-4 hover:border-[#d4b38a]/30 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-white tit text-sm">#{order.orderNumber}</p>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-zinc-500 text-xs font-sans">{fmtDate(order.createdAt)} · {order.items.length} item(s)</p>
              <p className="text-[#d4b38a] text-sm tit">{money(order.total)}</p>
            </div>
          </button>
        ))}

        {hasMore && !isLoading && (
          <button
            onClick={loadMore}
            className="w-full py-3 rounded-full border border-white/10 text-zinc-400 text-xs font-sans uppercase tracking-wider hover:text-white hover:border-white/20 transition-colors"
          >
            Load more
          </button>
        )}
        {isLoading && orders.length > 0 && (
          <div className="flex justify-center py-3">
            <span className="w-6 h-6 rounded-full border-2 border-[#d4b38a] border-t-transparent animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
