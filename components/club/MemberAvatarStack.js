"use client";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** True if the user was active within the last 2 minutes — the closest
 * honest "online" signal available from User.lastLoginAt without a real
 * presence system. */
export function isRecentlyActive(lastLoginAt) {
  if (!lastLoginAt) return false;
  return Date.now() - new Date(lastLoginAt).getTime() < 2 * 60_000;
}

const SIZE_CLASSES = {
  6: "w-6 h-6",
  7: "w-7 h-7",
  8: "w-8 h-8",
  9: "w-9 h-9",
  10: "w-10 h-10",
  12: "w-12 h-12",
  14: "w-14 h-14",
  16: "w-16 h-16",
};

export function Avatar({ user, size = 9, showPresence = false, className = "" }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES[9];
  const online = showPresence && isRecentlyActive(user?.lastLoginAt);

  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      <div
        className={`${sizeClass} rounded-full border-2 border-[#0c0c0c] bg-[#d4b38a]/20 flex items-center justify-center overflow-hidden`}
      >
        {user?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatar} alt={user?.name || "User"} className="w-full h-full object-cover" />
        ) : (
          <span className="text-[#d4b38a] text-[10px] font-semibold tit">{initials(user?.name) || "?"}</span>
        )}
      </div>
      {showPresence && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0c0c0c] ${
            online ? "bg-emerald-400" : "bg-zinc-600"
          }`}
        />
      )}
    </div>
  );
}

export default function MemberAvatarStack({ owner, members = [], max = 4 }) {
  const all = [owner, ...members.map((m) => m.user)].filter(Boolean);
  const visible = all.slice(0, max);
  const overflow = all.length - visible.length;

  return (
    <div className="flex items-center -space-x-2.5">
      {visible.map((u, idx) => (
        <Avatar key={u._id || idx} user={u} size={8} />
      ))}
      {overflow > 0 && (
        <div className="w-8 h-8 rounded-full border-2 border-[#0c0c0c] bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-300 tit">
          +{overflow}
        </div>
      )}
    </div>
  );
}
