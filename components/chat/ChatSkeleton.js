import Skeleton from "@/components/common/Skeleton";

export default function ChatSkeleton() {
  const rows = [
    { mine: false, w: "w-40" },
    { mine: true, w: "w-52" },
    { mine: false, w: "w-32" },
    { mine: false, w: "w-56" },
    { mine: true, w: "w-36" },
  ];

  return (
    <div className="flex-1 flex flex-col justify-end gap-3 px-4 py-4">
      {rows.map((r, i) => (
        <div key={i} className={`flex ${r.mine ? "justify-end" : "justify-start"}`}>
          <Skeleton className={`h-10 ${r.w} rounded-2xl`} />
        </div>
      ))}
    </div>
  );
}
