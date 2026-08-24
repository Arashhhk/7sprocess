"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useCart } from "@/contexts/CartContext";

// تصویر فنجان قبلاً از './assets/1.png' ایمپورت می‌شد؛
// اکنون از public/1.png سرو می‌شود (فایل را در public کپی کنید).
const cupImage = "/1.png";

export default function Home() {
  const router = useRouter();
  const { cart, openBasket } = useCart();

  // رفرنس‌ها برای المان‌های GSAP
  const titleRef = useRef(null);
  const onvanRef = useRef(null);
  const cupRef = useRef(null);
  const buttonsRef = useRef(null);

  // وضعیت‌های محلی برای منو

  useEffect(() => {
    // تنظیمات اولیه
    gsap.set(titleRef.current, { opacity: 0 });
    gsap.set(buttonsRef.current, { x: -200, opacity: 0 });
    gsap.set(cupRef.current, { opacity: 0, scale: 0 });

    const tl = gsap.timeline({ delay: 0.5 });

    // 1. انیمیشن عنوان
    tl.to(titleRef.current, {
      duration: 2,
      opacity: 1,
      ease: "power2.in",
    })
      // 2. انیمیشن فنجان
      .to(
        cupRef.current,
        {
          duration: 1.2,
          scale: 1.7,
          opacity: 1,
          ease: "back.out(1.7)",
          transformOrigin: "center center",
        },
        "-=0.3"
      )
      // 3. انیمیشن دکمه‌ها
      .to(
        buttonsRef.current,
        {
          duration: 1,
          x: 0,
          opacity: 1,
          ease: "power2.out",
          onComplete: () => {
            // 4. انیمیشن تنفسی و درخشش متن
            gsap.to(onvanRef.current, {
              textShadow:
                "0 0 25px rgba(255, 240, 200, 1), 0 0 40px rgba(255, 240, 200, 0.95), 0 0 55px rgba(255, 240, 200, 0.85), 0 0 70px rgba(255, 240, 200, 0.7)",
              duration: 2.65,
              ease: "sine.inOut",
            });
          },
        },
        "-=0.2"
      );
  }, []);

  return (
    <div
      className="h-screen flex flex-col font-sans overflow-hidden"
      dir="rtl"
      style={{
        background:
          "radial-gradient(circle, rgba(166, 123, 91, 1) 0%, rgba(10, 8, 8, 1) 60%)",
      }}
    >
      {/* Mobile Header */}
      <header className="bg-black text-white shadow-lg flex-shrink-0 mt-[1.2rem]">
        <div className="container mx-auto flex items-center justify-between px-4 py-2 h-12 sm:h-14">
          {/* Profile Button */}
          <button
            onClick={() => router.push("/profile")}
            className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 flex items-center justify-center rounded-md active:scale-95 active:bg-white/10 transition mt-1"
          >
            <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>

          {/* Cart Button */}
          <button
            onClick={openBasket}
            className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 flex items-center justify-center rounded-md relative active:scale-95 active:bg-white/10 transition mt-1"
            id="bascket"
          >
            <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m12-9l2 9M9 21h6" />
            </svg>
            {cart && cart.length > 0 && (
              <span className="absolute -top-1 -right-2 bg-[#d4b38a] text-[#0c0c0c] text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                {cart.reduce((total, item) => total + (item.quantity || 1), 0)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* محتوای اصلی */}
      <main className="container mx-auto px-4 flex-1 flex flex-col justify-between items-center py-3">
        {/* بلاک عنوان و تصویر */}
        <div className="flex flex-col justify-between items-center gap-1 w-full flex-[0.65]">
          <div
            className="flex flex-col justify-center items-center gap-1 mt-[3.5rem]"
            ref={titleRef}
            id="text"
          >
            <h1 className="text-[#D4AF7F] mb-3 font-bold" ref={onvanRef}>
              MOON COFFEE
            </h1>
            <p className="text-[#D4AF7F]" id="ni">Drinking the beautiful feeling of love</p>
          </div>

          <div className="p-1 w-[65vw] h-[65vw] sm:w-[55vw] sm:h-[55vw] flex items-center justify-center mt-6 max-h-[40vh]">
            <img
              ref={cupRef}
              src={cupImage}
              alt="Cup"
              className="w-full h-full object-contain scale-[1.7]"
            />
          </div>
        </div>

        {/* دکمه‌های انیمیشنی */}
        <div
          className="w-full flex flex-col justify-center items-center gap-2 flex-[0.35]"
          ref={buttonsRef}
        >
          {["MENU", "MAKING", "CLUB"].map((text) => (
            <button
              key={text}
              onClick={() => {
                if (text === "MENU") {
                  router.push("/menu");
                } else if (text === "MAKING") {
                  router.push("/making");
                } else if (text === "CLUB") {
                  router.push("/club");
                }
              }}
              className="w-[70%] text-[#D4AF7F] border-2 border-[#D4AF7F] rounded-xl font-semibold shadow-lg hover:bg-[#D4AF7F] hover:text-black transition-colors btn-responsive"
            >
              {text}
            </button>
          ))}
        </div>
      </main>

      {/* فوتر */}
      <footer className="bg-[#0A0808] text-white py-4 sm:py-5 md:py-6 mt-auto">
        <div className="container mx-auto px-4 text-center">
          <p className="text-[#F3E6D7] text-xs sm:text-sm md:text-base" id="seven">Made by Group 7</p>
        </div>
      </footer>
    </div>
  );
}
