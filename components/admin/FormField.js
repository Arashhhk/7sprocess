"use client";

export function Field({ label, children, hint }) {
  return (
    <div className="mb-4">
      <label className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-sans">{label}</label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="text-[11px] text-zinc-600 mt-1">{hint}</p>}
    </div>
  );
}

const inputClass =
  "w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#d4b38a]/50 transition-colors";

export function TextInput(props) {
  return <input {...props} className={`${inputClass} ${props.className || ""}`} />;
}

export function TextArea(props) {
  return <textarea {...props} className={`${inputClass} resize-none ${props.className || ""}`} />;
}

export function Select({ options, ...props }) {
  return (
    <select {...props} className={`${inputClass} ${props.className || ""}`}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-[#0c0c0c]">
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <span
        onClick={() => onChange(!checked)}
        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
          checked ? "bg-[#d4b38a] border-[#d4b38a]" : "border-white/20"
        }`}
      >
        {checked && (
          <svg className="w-3 h-3 text-[#0c0c0c]" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        )}
      </span>
      <span className="text-sm text-zinc-300">{label}</span>
    </label>
  );
}

export function SubmitButton({ isSubmitting, children }) {
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      className="w-full py-3 rounded-full text-sm font-sans tracking-widest uppercase bg-[#d4b38a] text-[#0c0c0c] hover:bg-[#c4a378] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
    >
      {isSubmitting && <span className="w-4 h-4 rounded-full border-2 border-[#0c0c0c] border-t-transparent spin-slow" />}
      {children}
    </button>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p className="text-red-400 text-xs mb-4">{children}</p>;
}
