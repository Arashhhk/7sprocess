"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useCart } from "@/contexts/CartContext";
import { api } from "@/lib/apiClient";
import { useToast } from "@/contexts/ToastContext";

export default function MobileMenu() {
  const router = useRouter();
  const { cart, addToCart, openBasket } = useCart();
  const { showToast } = useToast();

  // دسته‌بندی‌ها و محصولات واقعی از دیتابیس
  const [categories, setCategories] = useState([]);
  const [productsByCategory, setProductsByCategory] = useState({});
  const [isLoadingMenu, setIsLoadingMenu] = useState(true);

  // به صورت پیش‌فرض دسته‌بندی اول انتخاب می‌شود
  const [activePage, setActivePage] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [showQuantityPanel, setShowQuantityPanel] = useState(false);
  const mainRef = useRef(null);

  // بار اول: دسته‌بندی‌ها و محصولات هر دسته را از API واقعی بگیر
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const catRes = await api.get("/api/categories");
        const cats = catRes.data;
        if (cancelled) return;
        setCategories(cats);
        if (cats.length) setSelectedCategory(cats[0]._id);

        const productsMap = {};
        await Promise.all(
          cats.map(async (cat) => {
            const prodRes = await api.get(`/api/products?category=${cat._id}&limit=100`);
            productsMap[cat._id] = prodRes.data.map((p) => ({
              id: p._id,
              name: p.name,
              price: `$${Number(p.price).toLocaleString("en-US")}`,
              desc: p.description,
              img: p.images?.[0] || "/img/placeholder.jpg",
            }));
          })
        );
        if (!cancelled) setProductsByCategory(productsMap);
      } catch {
        // Menu just stays empty on failure — the page still renders.
      } finally {
        if (!cancelled) setIsLoadingMenu(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // دریافت محصولات دسته‌بندی انتخاب شده (فقط محصولات همان دسته‌بندی)
  const getCategoryItems = () => {
    if (!selectedCategory) return [];
    return productsByCategory[selectedCategory] || [];
  };

  const categoryItems = getCategoryItems();

  // تقسیم محصولات به صفحات (هر صفحه 2 محصول)
  const itemsPerPage = 2;
  const totalPages = Math.ceil(categoryItems.length / itemsPerPage);

  // دریافت محصولات صفحه فعلی (همیشه حداکثر 2 محصول)
  const getCurrentPageItems = () => {
    if (categoryItems.length === 0) return [];
    const startIndex = activePage * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, categoryItems.length);
    return categoryItems.slice(startIndex, endIndex);
  };

  const currentPageItems = getCurrentPageItems();

  // وقتی دسته‌بندی تغییر می‌کند، به صفحه اول برگرد و پنل را ببند
  useEffect(() => {
    setActivePage(0);
    setShowQuantityPanel(false);
    setSelectedItem(null);
  }, [selectedCategory]);

  // وقتی صفحه تغییر می‌کند، پنل را ببند
  useEffect(() => {
    setShowQuantityPanel(false);
    setSelectedItem(null);
  }, [activePage]);

  // مطمئن شو که activePage از totalPages بیشتر نمی‌شود
  useEffect(() => {
    if (activePage >= totalPages && totalPages > 0) {
      setActivePage(totalPages - 1);
    }
  }, [totalPages, activePage]);

  useEffect(() => {
    // انیمیشن ورود محتوا در هر تغییر صفحه
    gsap.fromTo(
      ".animate-item",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.15, ease: "power3.out" }
    );
  }, [activePage]);

  // تشخیص Swipe برای موبایل
  useEffect(() => {
    let touchStartY = 0;
    let touchEndY = 0;

    const handleTouchStart = (e) => {
      touchStartY = e.changedTouches[0].screenY;
    };

    const handleTouchEnd = (e) => {
      touchEndY = e.changedTouches[0].screenY;
      handleSwipe();
    };

    const handleSwipe = () => {
      const swipeDistance = touchStartY - touchEndY;
      const minSwipeDistance = 50;

      if (swipeDistance > minSwipeDistance && activePage < totalPages - 1) {
        setActivePage((p) => p + 1);
      } else if (swipeDistance < -minSwipeDistance && activePage > 0) {
        setActivePage((p) => p - 1);
      }
    };

    window.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [activePage, totalPages]);

  return (
    <div className="fixed inset-0 bg-[#0c0c0c] text-white flex flex-col font-sans select-none overflow-hidden">
      {/* Overlay for closing quantity panel */}
      {showQuantityPanel && (
        <>
          <div
            onClick={() => {
              setShowQuantityPanel(false);
              setSelectedItem(null);
              setQuantity(1);
            }}
            className="fixed inset-0 bg-black/50 z-40"
          />
          {/* Quantity Selection Panel - Centered */}
          {selectedItem && (
            <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
              <div
                className="bg-zinc-900 border border-[#d4b38a]/30 rounded-lg p-6 shadow-xl min-w-[280px] max-w-[90%] pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-white font-medium">{selectedItem.name}</span>
                  <button
                    onClick={() => {
                      setShowQuantityPanel(false);
                      setSelectedItem(null);
                      setQuantity(1);
                    }}
                    className="text-zinc-400 hover:text-white text-lg"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-zinc-400">Quantity:</span>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 rounded-full bg-zinc-800 text-[#d4b38a] flex items-center justify-center text-lg hover:bg-zinc-700 transition-colors"
                    >
                      −
                    </button>
                    <span className="text-white font-medium text-lg w-12 text-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-10 h-10 rounded-full bg-zinc-800 text-[#d4b38a] flex items-center justify-center text-lg hover:bg-zinc-700 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  onClick={async () => {
                    try {
                      await addToCart(selectedItem, quantity);
                      showToast({ title: "Added to basket", tone: "success" });
                    } catch (err) {
                      showToast({ title: "Couldn't add to basket", description: err.message, tone: "error" });
                    }
                    setShowQuantityPanel(false);
                    setSelectedItem(null);
                    setQuantity(1);
                  }}
                  className="w-full bg-[#d4b38a] text-[#0c0c0c]  tit py-3 rounded-lg text-lg font-medium hover:bg-[#c4a378] transition-colors uppercase tracking-wider"
                >
                  Add to Basket
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Top Header */}
      <header className="p-6 flex justify-between items-center z-20">
        <div className="text-xl font-bold tracking-tighter text-[#d4b38a] tit">MOON CAFFEE</div>
        <div
          onClick={openBasket}
          className="h-10 w-10 rounded-full border border-zinc-800 flex items-center justify-center relative cursor-pointer active:scale-95 transition"
          id="bascket"
        >
          <svg className="w-[18px] h-[18px] text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m12-9l2 9M9 21h6" />
          </svg>
          {cart && cart.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-[#d4b38a] text-[#0c0c0c] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
              {cart.reduce((total, item) => total + (item.quantity || 1), 0)}
            </span>
          )}
        </div>
      </header>

      {/* Fixed Category Selection */}
      <div className="fixed top-[88px] left-0 right-0 px-6 pt-4 pb-6 bg-[#0c0c0c] z-10">
        <div className="space-y-2">
          <p className="text-[#d4b38a] text-[10px] uppercase tracking-[0.3em] font-medium">Our Collection</p>
          <div className="flex overflow-x-auto gap-2 scrollbar-hide pb-2">
            {categories.map((category) => (
              <button
                key={category._id}
                onClick={() => setSelectedCategory(selectedCategory === category._id ? null : category._id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 whitespace-nowrap flex-shrink-0 ${
                  selectedCategory === category._id
                    ? "bg-[#d4b38a] text-[#0c0c0c]"
                    : "bg-zinc-800/50 text-white border border-white/10 hover:bg-zinc-700/50"
                }`}
              >
                {category.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div ref={mainRef} className="flex-1 px-6 flex flex-col justify-center gap-12 pt-24 pb-32">
        {isLoadingMenu ? (
          <div className="flex justify-center">
            <span className="w-8 h-8 rounded-full border-2 border-[#d4b38a] border-t-transparent animate-spin" />
          </div>
        ) : categories.length === 0 ? (
          <p className="text-center text-zinc-500 text-sm">Menu is being set up — check back soon.</p>
        ) : (
        <div className="space-y-14">
          {currentPageItems.map((item, index) => (
            <div
              key={`${item.id}-${activePage}-${index}`}
              className={`flex items-center gap-6 animate-item ${index % 2 !== 0 ? "flex-row-reverse" : ""}`}
            >
              {/* Image Container with Organic Shape */}
              <div className="w-[58%] aspect-square rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl">
                <img src={item.img} className="w-full h-full object-cover active:scale-95 transition-transform duration-500" alt="cup" />
              </div>

              {/* Text Info */}
              <div className="w-[35%] flex-1 aspect-square rounded-[2rem] justify-center items-center space-y-3 pb-[10px] p-[1rem]">
                <div className="space-y-1">
                  <h3 className="text-2xl font-light leading-tight">{item.name}</h3>
                  <p className="text-[#d4b38a] font-medium">{item.price}</p>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed uppercase tracking-widest">{item.desc}</p>
                <button
                  onClick={() => {
                    setSelectedItem(item);
                    setQuantity(1);
                    setShowQuantityPanel(true);
                  }}
                  className="w-full flex items-center justify-between text-[12px] py-2 px-4 text-[#d4b38a] active:opacity-50 transition-opacity uppercase tracking-widest border border-white/10 rounded-[2rem]"
                  id="add-order"
                >
                  <span>Order</span>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Interactive Bottom Navigation (fixed at bottom) */}
      <footer className="absolute bottom-0 left-0 right-0 pb-8 flex flex-col items-center gap-6">
        {/* Pagination Dots */}
        <div className="flex gap-3" id="page">
          {Array.from({ length: totalPages }).map((_, i) => (
            <div
              key={i}
              onClick={() => setActivePage(i)}
              className={`h-1 transition-all duration-500 rounded-full ${activePage === i ? "w-8 bg-[#d4b38a]" : "w-2 bg-zinc-800"}`}
            />
          ))}
        </div>

        {/* Tab Bar: Home / Menu (active) / Making / Club */}
        <nav className="w-full max-w-[300px] bg-zinc-900/50 backdrop-blur-xl border border-white/5 py-4 px-6 rounded-[2.5rem] flex justify-between items-center">
          {/* Home (main) */}
          <svg
            onClick={() => router.push("/")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>

          {/* Menu (current page - active) */}
          <div className="relative">
            <svg className="w-5 h-5 text-[#d4b38a]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 11h14M5 11a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 01-2 2M5 11v6a2 2 0 002 2h10a2 2 0 002-2v-6m-9 0V9a2 2 0 012-2h2a2 2 0 012 2v2" />
            </svg>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#d4b38a] rounded-full" />
          </div>

          {/* Making page */}
          <svg
            onClick={() => router.push("/making")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>

          {/* Club page */}
          <svg
            onClick={() => router.push("/club")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.09 9.09 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
          </svg>
        </nav>
      </footer>

      {/* Background Decorative Element */}
      <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#d4b38a]/5 blur-[100px] rounded-full pointer-events-none" />
    </div>
  );
}
