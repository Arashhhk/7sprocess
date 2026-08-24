export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-8 py-16 gap-3">
      <div className="w-16 h-16 rounded-full border border-red-400/30 bg-red-400/5 flex items-center justify-center text-red-400 mb-1">
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      </div>
      <p className="tit text-white text-base">Something went wrong</p>
      <p className="text-zinc-500 text-xs leading-relaxed max-w-[240px]">
        {message || "We couldn't load this right now. Please try again."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-6 py-2.5 rounded-full border-2 border-[#d4b38a] text-[#d4b38a] text-sm tit hover:bg-[#d4b38a] hover:text-black transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}
