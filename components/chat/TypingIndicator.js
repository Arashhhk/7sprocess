export default function TypingIndicator({ name }) {
  return (
    <div className="bubble-in flex justify-start px-4">
      <div className="bg-zinc-800/80 border border-white/5 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
        {name && <span className="text-[10px] text-zinc-500 ni">{name}</span>}
        <div className="flex items-center gap-1">
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-zinc-400" style={{ animationDelay: "0ms" }} />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-zinc-400" style={{ animationDelay: "150ms" }} />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-zinc-400" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
}
