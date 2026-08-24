"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

const AdminLanguageContext = createContext(undefined);

/**
 * Admin panel language toggle (EN / FA). Persisted in localStorage.
 * Actual text swapping happens in components/admin/AdminTranslator.js,
 * which walks the rendered DOM and swaps known English strings for their
 * Persian equivalents -- see lib/i18n/adminDictionary.js. This context
 * only tracks which language is currently selected.
 */
export function AdminLanguageProvider({ children }) {
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("adminLocale");
    if (saved === "fa" || saved === "en") setLocale(saved);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next = prev === "en" ? "fa" : "en";
      window.localStorage.setItem("adminLocale", next);
      return next;
    });
  }, []);

  return (
    <AdminLanguageContext.Provider value={{ locale, toggleLocale }}>
      {children}
    </AdminLanguageContext.Provider>
  );
}

export function useAdminLanguage() {
  const ctx = useContext(AdminLanguageContext);
  if (ctx === undefined) {
    throw new Error("useAdminLanguage must be used within AdminLanguageProvider");
  }
  return ctx;
}
