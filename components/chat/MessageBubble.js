"use client";

function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({ message, isMine, isSeen }) {
  const senderId = message.sender?._id ?? message.sender;

  return (
    <div className={`bubble-in flex ${isMine ? "justify-end" : "justify-start"} px-4`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 ${
          isMine
            ? "bg-[#d4b38a] text-[#0c0c0c] rounded-br-md"
            : "bg-zinc-800/80 text-white rounded-bl-md border border-white/5"
        } ${message.isFailed ? "opacity-60 border border-red-400/50" : ""}`}
      >
        {message.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.imageUrl}
            alt="Shared"
            className="rounded-xl mb-1.5 max-w-full max-h-64 object-cover"
          />
        )}
        {message.content && <p className="text-sm leading-snug whitespace-pre-wrap break-words">{message.content}</p>}

        <div className={`flex items-center gap-1 mt-1 ${isMine ? "justify-end" : "justify-start"}`}>
          <span className={`text-[10px] ${isMine ? "text-black/50" : "text-zinc-500"}`}>
            {formatTime(message.createdAt)}
          </span>
          {message.isPending && (
            <span className={`text-[10px] ${isMine ? "text-black/50" : "text-zinc-500"}`}>· Sending</span>
          )}
          {message.isFailed && <span className="text-[10px] text-red-500">· Failed</span>}
          {isMine && !message.isPending && !message.isFailed && (
            <svg
              className={`w-3.5 h-3.5 ${isSeen ? "text-blue-600" : "text-black/40"}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12.5l5 5L14 8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12.5l5 5L22 8" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
