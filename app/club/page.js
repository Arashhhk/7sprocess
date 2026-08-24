"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useClub } from "@/hooks/useClub";
import { useCountdown } from "@/hooks/useCountdown";
import MemberCard from "@/components/club/MemberCard";
import ClubGridSkeleton from "@/components/club/ClubGridSkeleton";
import MemberSearchBar from "@/components/club/MemberSearchBar";
import ClubRequestsPanel from "@/components/club/ClubRequestsPanel";
import CountdownBadge from "@/components/club/CountdownBadge";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import PullToRefreshContainer from "@/components/common/PullToRefreshContainer";
import AuthModal from "@/components/auth/AuthModal";

/** Signed-out / not-yet-eligible landing state for the Club page. */
function LockedState({ isAuthenticated, demoModeEnabled, onSignIn, onEnterDemo, isEnteringDemo }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-4">
      <div className="w-16 h-16 rounded-full border border-[#d4b38a]/30 bg-[#d4b38a]/5 flex items-center justify-center text-[#d4b38a]">
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
          />
        </svg>
      </div>
      <h2 className="tit text-white text-lg">The Club is members-only</h2>
      <p className="text-zinc-500 text-xs leading-relaxed max-w-[260px]">
        Club access opens automatically for a limited time right after your next successful order.
      </p>
      {!isAuthenticated ? (
        <button
          onClick={onSignIn}
          className="mt-2 px-6 py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider active:scale-95 transition-transform"
        >
          Sign in
        </button>
      ) : (
        <a
          href="/menu"
          className="mt-2 px-6 py-3 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs tit uppercase tracking-wider active:scale-95 transition-transform"
        >
          Order now
        </a>
      )}
      {isAuthenticated && demoModeEnabled && (
        <button
          onClick={onEnterDemo}
          disabled={isEnteringDemo}
          className="mt-1 px-6 py-2.5 rounded-full border border-white/10 text-zinc-300 text-xs tit uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-60"
        >
          {isEnteringDemo ? "Entering..." : "Try Demo Mode"}
        </button>
      )}
    </div>
  );
}

function AccessBanner({ expiresAt, source }) {
  const { label, isUrgent } = useCountdown(expiresAt, { urgentThresholdMs: 5 * 60_000 });
  return (
    <div className="flex-shrink-0 mx-4 mb-4 rounded-2xl border border-[#d4b38a]/25 bg-[#d4b38a]/5 px-4 py-3 flex items-center justify-between">
      <div>
        <p className="text-white text-sm tit">You're in the Club</p>
        <p className="text-zinc-500 text-[10px] ni uppercase tracking-wider">
          {source === "demo" ? "Demo access" : "Unlocked by your order"}
        </p>
      </div>
      <div className="text-right">
        <p className={`font-sans text-sm ${isUrgent ? "text-red-300" : "text-[#d4b38a]"}`}>{label} left</p>
      </div>
    </div>
  );
}

export default function ClubRoomPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { access, room, isLoading, error, actionError, enterDemo, sendRequest, decideRequest, refresh } =
    useClub();

  const [search, setSearch] = useState("");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isEnteringDemo, setIsEnteringDemo] = useState(false);
  const gridRef = useRef(null);

  const members = useMemo(() => {
    if (!room?.members) return [];
    const q = search.trim().toLowerCase();
    if (!q) return room.members;
    return room.members.filter((m) => m.user?.name?.toLowerCase().includes(q));
  }, [room, search]);

  useEffect(() => {
    if (!isLoading && members.length && gridRef.current) {
      gsap.fromTo(
        gridRef.current.querySelectorAll(".animate-item"),
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" }
      );
    }
  }, [isLoading, members.length]);

  useEffect(() => {
    if (actionError) {
      showToast({ title: "Something went wrong", description: actionError, tone: "error" });
    }
  }, [actionError, showToast]);

  const handleEnterDemo = async () => {
    setIsEnteringDemo(true);
    const ok = await enterDemo();
    setIsEnteringDemo(false);
    if (ok) {
      showToast({ title: "Demo access granted", description: "You're now in the Club room.", tone: "success" });
    }
  };

  const handleSendRequest = async (toUserId) => {
    const ok = await sendRequest(toUserId);
    if (ok) {
      showToast({ title: "Request sent", description: "They'll see it in the Club room.", tone: "success" });
    }
  };

  const handleDecide = async (requestId, decision) => decideRequest(requestId, decision);

  return (
    <div
      className="h-screen flex flex-col font-sans overflow-hidden"
      style={{ background: "radial-gradient(circle, rgba(166,123,91,0.25) 0%, #0c0c0c 55%)" }}
    >
      {/* Header */}
      <header className="flex-shrink-0 px-6 pt-6 pb-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] ni">Moon Coffee</p>
          <h1 className="tit text-white text-2xl">Club</h1>
        </div>
        {access?.hasAccess && <CountdownBadge targetDate={access.expiresAt} urgentThresholdMs={5 * 60_000} />}
      </header>

      {isLoading ? (
        <div className="flex-1 min-h-0">
          <ClubGridSkeleton />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !isAuthenticated || !access?.hasAccess ? (
        <LockedState
          isAuthenticated={isAuthenticated}
          demoModeEnabled={access?.demoModeEnabled}
          onSignIn={() => setShowAuthModal(true)}
          onEnterDemo={handleEnterDemo}
          isEnteringDemo={isEnteringDemo}
        />
      ) : (
        <>
          <AccessBanner expiresAt={access.expiresAt} source={access.source} />

          <div className="flex-1 min-h-0">
            <PullToRefreshContainer onRefresh={refresh} className="pb-28">
              {room?.incomingRequests?.length > 0 && (
                <div className="px-4 mb-5 space-y-2">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">
                    Incoming Requests ({room.incomingRequests.length})
                  </p>
                  <ClubRequestsPanel requests={room.incomingRequests} onDecide={handleDecide} />
                </div>
              )}

              {room?.myChats?.length > 0 && (
                <div className="px-4 mb-5 space-y-2">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">Accepted Chats</p>
                  <div className="space-y-2.5">
                    {room.myChats.map(({ room: chatRoom, otherMember }) => (
                      <button
                        key={chatRoom._id}
                        onClick={() => router.push(`/club/chat/${chatRoom._id}`)}
                        className="w-full flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3 text-left"
                      >
                        <span className="text-white text-sm tit truncate">{otherMember?.name || "Chat"}</span>
                        <span className="text-[#d4b38a] text-[10px] uppercase tracking-wider ni">Open →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-4 mb-2">
                <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] ni">
                  Online Members ({room?.members?.length ?? 0})
                </p>
              </div>
              <div className="mb-4">
                <MemberSearchBar search={search} onSearchChange={setSearch} />
              </div>

              {members.length === 0 ? (
                <EmptyState
                  title={search ? "No members match" : "No one else is here yet"}
                  description={
                    search ? "Try a different search." : "Check back soon — the room fills up as orders come in."
                  }
                />
              ) : (
                <div ref={gridRef} className="space-y-2.5 px-4">
                  {members.map((m, idx) => (
                    <MemberCard key={m.user._id} member={m} onSendRequest={handleSendRequest} animateIndex={idx} />
                  ))}
                </div>
              )}
            </PullToRefreshContainer>
          </div>
        </>
      )}

      {/* Bottom nav */}
      <footer className="flex-shrink-0 pb-6 pt-2 flex flex-col items-center gap-4">
        <nav className="w-full max-w-[300px] bg-zinc-900/50 backdrop-blur-xl border border-white/5 py-4 px-6 rounded-[2.5rem] flex justify-between items-center">
          <svg
            onClick={() => router.push("/")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <svg
            onClick={() => router.push("/menu")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 11h14M5 11a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 01-2 2M5 11v6a2 2 0 002 2h10a2 2 0 002-2v-6m-9 0V9a2 2 0 012-2h2a2 2 0 012 2v2" />
          </svg>
          <svg
            onClick={() => router.push("/making")}
            className="w-5 h-5 text-zinc-500 active:text-[#d4b38a] transition-colors cursor-pointer"
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <div className="relative">
            <svg className="w-5 h-5 text-[#d4b38a]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.09 9.09 0 003.741-.479 3 3 0 00-4.682-2.72M12 12.75a5.995 5.995 0 00-5.058 2.772M15 6.75a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#d4b38a] rounded-full" />
          </div>
        </nav>
      </footer>

      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} onSuccess={() => { setShowAuthModal(false); refresh(); }} />
      )}
    </div>
  );
}
