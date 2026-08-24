import Skeleton from "@/components/common/Skeleton";

function MemberRowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3">
      <Skeleton className="w-10 h-10 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="w-24 h-3" />
        <Skeleton className="w-16 h-2.5" />
      </div>
      <Skeleton className="w-20 h-8 rounded-full" />
    </div>
  );
}

/** Loading placeholder for the public Club room's member list. */
export default function ClubGridSkeleton({ count = 4 }) {
  return (
    <div className="space-y-2.5 px-4">
      {Array.from({ length: count }).map((_, i) => (
        <MemberRowSkeleton key={i} />
      ))}
    </div>
  );
}
