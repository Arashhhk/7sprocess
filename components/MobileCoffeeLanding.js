"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useCart } from "@/contexts/CartContext";
import { api } from "@/lib/apiClient";

// این تصاویر قبلاً از './assets/img2/...' ایمپورت می‌شدند؛
// اکنون از public/img2 سرو می‌شوند (فایل‌ها را در public کپی کنید).
const backgroundimg = "/img2/1.jpg";
const cupImage = "/img2/2.png";

export default function MobileCoffeeLanding() {
  const router = useRouter();
  const { openBasket, handleMakingFinish } = useCart();

  const cupRef = useRef(null);
  const textRef = useRef(null);

  const [activeLayer, setActiveLayer] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLayers, setSelectedLayers] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isFinishing, setIsFinishing] = useState(false);

  // آیتم‌های میکینگ (مستقل از منو -- مدل و قیمت جدا از محصولات)
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/making-items")
      .then((res) => {
        if (!cancelled) {
          setProducts(res.data.map((item) => ({ id: item._id, name: item.name, price: item.price, image: item.image })));
        }
      })
      .catch(() => {
        // Layer picker just stays empty on failure.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // محاسبه قیمت با ۲۰٪ افزایش (قیمت محصول عددی است)
  const getPriceWithIncrease = (price) => Math.round(price * 1.2);

  // لاگ گرفتن از آرایه لایه‌های انتخاب‌شده
  useEffect(() => {
    console.log("Selected layers:", selectedLayers);
  }, [selectedLayers]);

  useEffect(() => {
    gsap.fromTo(
      cupRef.current,
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, duration: 1.2, ease: "power3.out" }
    );

    gsap.fromTo(
      textRef.current,
      { y: -20, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, delay: 0.3 }
    );
  }, []);

  const handleLayerClick = (layer) => {
    setActiveLayer(layer);
    setIsModalOpen(true);
  };

  const handleProductSelect = (product) => {
    if (!activeLayer) return;

    const priceWithIncrease = getPriceWithIncrease(product.price);

    setSelectedLayers((prev) => [
      ...prev.filter((item) => item.layer !== activeLayer),
      {
        layer: activeLayer,
        item: product.name,
        price: priceWithIncrease,
      },
    ]);

    setIsModalOpen(false);
  };

  const handleFinishClick = async () => {
    // باید هر سه لایه انتخاب شده باشند
    if (selectedLayers.length < 3) {
      setErrorMessage("هنوز تمام لایه‌های لیوان را انتخاب نکردی.");
      setTimeout(() => setErrorMessage(""), 2500);
      return;
    }

    setIsFinishing(true);
    try {
      const added = await handleMakingFinish(selectedLayers);
      if (added) {
        router.push("/");
      } else {
        setErrorMessage("مشکلی پیش اومد، دوباره امتحان کن.");
        setTimeout(() => setErrorMessage(""), 2500);
      }
    } finally {
      setIsFinishing(false);
    }
  };

  // متن نمایش داده شده کنار لیوان برای هر لایه
  const getLayerLabel = (layer) => {
    const found = selectedLayers.find((l) => l.layer === layer);
    return found ? found.item : `Layer ${layer}`;
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      <img
        ref={cupRef}
        src={backgroundimg}
        alt="Coffee Cup"
        className="absolute inset-0 w-full h-full object-cover"
      />

      <div className="w-full relative flex flex-col h-full pt-6 pb-32">
        {/* Top Header aligned with app style */}
        <div className="px-6 mb-4 flex items-center justify-between">
          <button
            onClick={() => router.push("/")}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-[#d4b38a]/50 text-[#d4b38a] active:scale-95 transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div
            onClick={openBasket}
            className="h-10 w-10 rounded-full border border-[#d4b38a]/60 flex items-center justify-center relative cursor-pointer active:scale-95 transition"
            id="bascket"
          >
            <svg className="w-[18px] h-[18px] text-[#d4b38a]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m12-9l2 9M9 21h6" />
            </svg>
          </div>
        </div>

        {/* Header */}
        <div ref={textRef} className="w-full text-center mb-4 border-t-[15px] border-black">
          <h1 className="text-[#d4b38a] text-[3rem] font-semibold tit ">Moon Coffee</h1>
          <p className="text-[#D4AF7F] text-[1.2rem] mt-1 ni">
            Beauty comes from free choice, not limits
          </p>
        </div>

        {/* محتوا */}
        <div className="space-y-6 flex-1 flex flex-col">
          {/* تصویر مرکزی + لایه‌ها */}
          <div className="flex-1 flex items-center justify-center">
            <div className="flex w-[80vw] max-w-md items-stretch justify-between">
              {/* متن لایه‌ها - سمت چپ */}
              <div className="mr-4 flex flex-col justify-between text-left text-sm sm:text-base pt-[2.5rem] pb-[3rem] mb-[2rem] ">
                <span className={`tracking-wider tit w-auto whitespace-nowrap text-[#d4b38a] uppercase ${activeLayer === 1 ? "text-[#d4b38a] font-semibold" : "text-[#d4b38a]"}`}>
                  {getLayerLabel(1)}
                </span>
                <span className={`tracking-wider tit w-auto whitespace-nowrap text-[#d4b38a] uppercase ${activeLayer === 2 ? "text-[#d4b38a] font-semibold" : "text-[#d4b38a]"}`}>
                  {getLayerLabel(2)}
                </span>
                <span className={`tracking-wider tit w-auto whitespace-nowrap text-[#d4b38a] uppercase ${activeLayer === 3 ? "text-[#d4b38a] font-semibold" : "text-[#d4b38a]"}`}>
                  {getLayerLabel(3)}
                </span>
              </div>

              {/* تصویر فنجان */}
              <div className="flex-1 flex items-center justify-center">
                <div className="p-1 w-[65vw] h-[65vw] max-h-[40vh] flex items-center justify-center">
                  <img
                    src={cupImage}
                    alt="Cup"
                    className="w-full h-full object-contain pl-[1rem]"
                  />
                </div>
              </div>
            </div>
          </div>
          {/* Layer Buttons */}
          <div className="space-y-3 w-[80%] m-auto">
            <div className="flex gap-4 justify-between mb-[2rem]">
              {[1, 2, 3].map((layer) => (
                <button
                  key={layer}
                  onClick={() => handleLayerClick(layer)}
                  className={`w-[20%] ni aspect-square w-16 flex items-center justify-center rounded-full border text-[1rem] backdrop-blur-md bg-white/10 shadow-lg
                  ${activeLayer === layer
                    ? "border-[2px] border-[#d4b38a] text-[#F5F5F5]"
                    : "border-[2px] border-[#d4b38a] text-[#F5F5F5]"}`}
                >
                  Layer {layer}
                </button>
              ))}
            </div>

            {/* Finish */}
            <button
              onClick={handleFinishClick}
              disabled={isFinishing}
              className="w-full py-3 rounded-full border-[2px] border-[#d4b38a] text-[#F5F5F5] backdrop-blur-md bg-white/10 tit disabled:opacity-60"
            >
              {isFinishing ? "ADDING..." : "ADD TO BASKET"}
            </button>
          </div>
        </div>
      </div>

      {/* Error toast overlay */}
      {errorMessage && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto px-6 py-3 sm:px-8 sm:py-4 rounded-2xl bg-[#d4b38a] bg-opacity-95 text-[#0c0c0c] text-sm sm:text-base shadow-2xl tit">
            {errorMessage}
          </div>
        </div>
      )}

      {/* Footer (home / menu / making) - fixed at bottom */}
      <footer className="absolute bottom-0 left-0 right-0 pb-6 flex flex-col items-center gap-4">
        <nav className="w-full max-w-[300px] bg-zinc-900/50 backdrop-blur-xl border border-white/5 py-4 px-6 rounded-[2.5rem] flex justify-between items-center">
          {/* Home (main page) */}
          <svg
            onClick={() => router.push("/")}
            className="w-5 h-5 text-zinc-300 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>

          {/* Menu (go to menu page) */}
          <svg
            onClick={() => router.push("/menu")}
            className="w-5 h-5 text-zinc-300 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 11h14M5 11a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 01-2 2M5 11v6a2 2 0 002 2h10a2 2 0 002-2v-6m-9 0V9a2 2 0 012-2h2a2 2 0 012 2v2" />
          </svg>

          {/* Making (current page - active) */}
          <div className="relative">
            <svg
              className="w-5 h-5 text-[#d4b38a]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#d4b38a] rounded-full" />
          </div>

          {/* Club page */}
          <svg
            onClick={() => router.push("/club")}
            className="w-5 h-5 text-zinc-300 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.09 9.09 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
          </svg>
        </nav>
      </footer>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-end z-50">
          <div className="w-full max-h-[60vh] bg-[#d4b38a] rounded-t-3xl p-6 overflow-y-auto">
            <h3 className="text-white text-center mb-4 tit">
              Select for Layer {activeLayer}
            </h3>

            <div className="space-y-3">
              {products.map((product, index) => (
                <button
                  key={`${product.id}-${index}`}
                  onClick={() => handleProductSelect(product)}
                  className="w-full flex justify-between px-4 py-3 rounded-xl border border-gold text-gold"
                >
                  <span>{product.name}</span>
                  <span>${Number(product.price).toLocaleString("en-US")}</span>
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsModalOpen(false)}
              className="w-full mt-4 text-xs text-gray-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
