"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(undefined);

let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({ title, description, tone = "default", duration = 4500 }) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, title, description, tone }]);
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
      return id;
    },
    [dismiss]
  );

  const value = { toasts, showToast, dismiss };

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (ctx === undefined) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
