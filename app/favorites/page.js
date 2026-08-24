"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites } from "@/hooks/useFavorites";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/contexts/ToastContext";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US")}`;
}

export default function FavoritesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { favorites, isLoading, error, refresh, remove } = useFavorites();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-white tit text-lg mb-4">Sign in to see your favorites</p>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider"
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const handleRemove = async (productId) => {
    try {
      await remove(productId);
      showToast({ title: "Removed from favorites", tone: "default" });
    } catch (err) {
      showToast({ title: "Couldn't remove", description: err.message, tone: "error" });
    }
  };

  const handleAddToCart = async (product) => {
    try {
      await addToCart({ id: product._id }, 1);
      showToast({ title: "Added to basket", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't add to basket", description: err.message, tone: "error" });
    }
  };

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
          <h1 className="tit text-white text-xl">Favorites</h1>
        </div>
      </header>

      <div className="px-4">
        {error && <ErrorState message={error} onRetry={refresh} />}

        {!error && isLoading && (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-2xl" />
            ))}
          </div>
        )}

        {!error && !isLoading && favorites.length === 0 && (
          <EmptyState
            title="No favorites yet"
            description="Tap the heart on any drink to save it here."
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

        {!error && !isLoading && favorites.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {favorites.map((fav) => {
              const product = fav.product;
              if (!product) return null;
              return (
                <div key={fav._id} className="rounded-2xl border border-white/10 bg-zinc-900/60 overflow-hidden">
                  <div className="relative aspect-square bg-zinc-800">
                    {product.images?.[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                    )}
                    <button
                      onClick={() => handleRemove(product._id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-[#d4b38a]"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 21s-6.716-4.35-9.428-8.09C.6 10.147 1.03 6.29 4.318 4.51 6.6 3.28 9.3 3.86 12 6.53c2.7-2.67 5.4-3.25 7.682-2.02 3.288 1.78 3.718 5.637 1.746 8.4C18.716 16.65 12 21 12 21z" />
                      </svg>
                    </button>
                  </div>
                  <div className="p-3">
                    <p className="text-white text-xs tit truncate">{product.name}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[#d4b38a] text-xs font-sans">{money(product.price)}</span>
                      <button
                        onClick={() => handleAddToCart(product)}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-[#d4b38a] text-[#0c0c0c] font-sans uppercase tracking-wider"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
