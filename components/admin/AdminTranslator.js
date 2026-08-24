"use client";

import { useEffect, useRef } from "react";
import { useAdminLanguage } from "@/contexts/AdminLanguageContext";
import { ADMIN_DICTIONARY } from "@/lib/i18n/adminDictionary";

// Secondary pass for "<number> <word>" patterns (e.g. "12 categories",
// "3 coupons") where the number changes on every render, so it can never
// be an exact dictionary key. Only the trailing word is swapped.
const COUNT_WORD_DICTIONARY = {
  categories: "دسته‌بندی",
  category: "دسته‌بندی",
  coupons: "کوپن",
  coupon: "کوپن",
  discounts: "تخفیف",
  discount: "تخفیف",
  orders: "سفارش",
  order: "سفارش",
  products: "محصول",
  product: "محصول",
  customers: "مشتری",
  customer: "مشتری",
  reviews: "نظر",
  review: "نظر",
  members: "عضو",
  member: "عضو",
  items: "مورد",
  item: "مورد",
  transactions: "تراکنش",
  transaction: "تراکنش",
  users: "کاربر",
  user: "کاربر",
};
const COUNT_WORD_PATTERN = new RegExp(
  `^([0-9,]+)\\s+(${Object.keys(COUNT_WORD_DICTIONARY).join("|")})$`,
  "i"
);

/**
 * Wraps the admin panel and translates it EN <-> FA at the DOM level.
 *
 * Why DOM-level instead of per-component t() calls: the admin panel has
 * ~17 pages and hundreds of scattered strings. Rather than touching every
 * file, this walks all rendered text nodes inside the wrapper and swaps
 * any that EXACTLY match a known English label (see adminDictionary.js)
 * for its Persian translation. Dynamic data (customer names, prices,
 * order numbers, etc.) never matches a dictionary entry, so it's never
 * touched -- only known static UI labels are affected.
 *
 * A WeakMap remembers each text node's original English content the
 * first time it's seen, so toggling back to English always restores the
 * exact original text (not just "whatever wasn't translated").
 */
export default function AdminTranslator({ children }) {
  const { locale } = useAdminLanguage();
  const containerRef = useRef(null);
  const originalTextMap = useRef(new WeakMap());
  const observerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const applyPass = () => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parentTag = node.parentElement?.tagName;
          if (parentTag === "SCRIPT" || parentTag === "STYLE") return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      const nodes = [];
      let current;
      // eslint-disable-next-line no-cond-assign
      while ((current = walker.nextNode())) {
        nodes.push(current);
      }

      for (const node of nodes) {
        if (!originalTextMap.current.has(node)) {
          originalTextMap.current.set(node, node.nodeValue);
        }
        const original = originalTextMap.current.get(node);
        const trimmed = original.trim();
        if (!trimmed) continue;

        if (locale === "fa" && ADMIN_DICTIONARY[trimmed]) {
          const translated = original.replace(trimmed, ADMIN_DICTIONARY[trimmed]);
          if (node.nodeValue !== translated) node.nodeValue = translated;
        } else if (locale === "fa" && COUNT_WORD_PATTERN.test(trimmed)) {
          const match = trimmed.match(COUNT_WORD_PATTERN);
          const word = COUNT_WORD_DICTIONARY[match[2].toLowerCase()];
          const translated = original.replace(trimmed, `${match[1]} ${word}`);
          if (node.nodeValue !== translated) node.nodeValue = translated;
        } else if (node.nodeValue !== original) {
          node.nodeValue = original;
        }
      }
    };

    // Run once immediately, then keep re-running as React re-renders
    // (new orders loading in, filters changing, etc.) without fighting
    // our own writes -- disconnect while we mutate, reconnect after.
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        observerRef.current?.disconnect();
        applyPass();
        observerRef.current?.observe(container, { childList: true, subtree: true, characterData: true });
      });
    };

    observerRef.current = new MutationObserver(schedule);
    applyPass();
    observerRef.current.observe(container, { childList: true, subtree: true, characterData: true });

    return () => observerRef.current?.disconnect();
  }, [locale]);

  return (
    // Deliberately NOT setting dir="rtl" for Persian: the admin panel's
    // tables, grids, and flex layouts (text-left, ml-/mr-, etc.) were all
    // built assuming LTR and visibly break under a blanket RTL flip
    // (headers misaligned from their columns, Club member cards jumbled).
    // Persian text still renders correctly inside an LTR container -- the
    // browser's bidi algorithm shapes the RTL script fine -- it's just
    // left-anchored instead of right-anchored, which is the safer tradeoff
    // until the components are actually redesigned for RTL.
    <div ref={containerRef} className={locale === "fa" ? "font-sans" : ""}>
      {children}
    </div>
  );
}
