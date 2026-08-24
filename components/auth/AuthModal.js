"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function AuthModal({ onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim() });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-black/70" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[90vh] bg-[#0c0c0c] rounded-t-3xl border-t border-[#d4b38a]/40 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-white/10">
          <h2 className="text-[#d4b38a] text-lg font-semibold tit">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="flex rounded-full bg-zinc-900/60 border border-white/10 p-1">
            {["login", "register"].map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-full text-xs tit uppercase tracking-wider transition-colors ${
                  mode === m ? "bg-[#d4b38a] text-[#0c0c0c]" : "text-zinc-400"
                }`}
              >
                {m === "login" ? "Log in" : "Sign up"}
              </button>
            ))}
          </div>

          {mode === "register" && (
            <div>
              <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 transition-colors"
              />
            </div>
          )}

          {mode === "register" && (
            <div>
              <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="+1 555 123 4567"
                className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 transition-colors"
              />
              <p className="text-[11px] text-zinc-600 mt-1">No verification code needed -- just enter it.</p>
            </div>
          )}

          <div>
            <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 transition-colors"
            />
          </div>

          <div>
            <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 transition-colors"
            />
          </div>

          {error && <p className="text-red-400 text-xs">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-full text-sm tit tracking-widest uppercase bg-[#d4b38a] text-[#0c0c0c] hover:bg-[#c4a378] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting && <span className="w-4 h-4 rounded-full border-2 border-[#0c0c0c] border-t-transparent spin-slow" />}
            {mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
