"use client";

import Skeleton from "@/components/common/Skeleton";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";

/**
 * @param {Array<{key:string,label:string,render:(row)=>ReactNode,className?:string,mobile?:boolean}>} columns
 * `mobile: true` columns are also shown in the stacked mobile card view
 * (in addition to whatever `renderMobileTitle`/`renderMobileSubtitle` show).
 */
export default function DataTable({
  columns,
  rows,
  keyField = "_id",
  onRowClick,
  isLoading,
  error,
  onRetry,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  renderMobileTitle,
  renderMobileSubtitle,
  renderMobileMeta,
}) {
  if (isLoading) {
    return (
      <div className="px-4 lg:px-8 space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="w-full h-14 rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const mobileColumns = columns.filter((c) => c.mobile);

  return (
    <>
      {/* Desktop table */}
      <div className="hidden lg:block px-8">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-md overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-[10px] uppercase tracking-wider text-zinc-500 font-normal font-sans ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row[keyField]}
                  onClick={() => onRowClick?.(row)}
                  className={`border-b border-white/5 last:border-0 ${
                    onRowClick ? "cursor-pointer hover:bg-white/5" : ""
                  } transition-colors`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3.5 text-zinc-300 ${col.className || ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile card list */}
      <div className="lg:hidden px-4 space-y-2.5">
        {rows.map((row) => (
          <div
            key={row[keyField]}
            onClick={() => onRowClick?.(row)}
            className={`rounded-2xl border border-white/10 bg-zinc-900/50 backdrop-blur-md p-4 ${
              onRowClick ? "active:scale-[0.98] cursor-pointer" : ""
            } transition-transform`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="min-w-0">
                <p className="text-white text-sm font-sans truncate">{renderMobileTitle?.(row)}</p>
                {renderMobileSubtitle && (
                  <p className="text-zinc-500 text-xs mt-0.5 truncate">{renderMobileSubtitle(row)}</p>
                )}
              </div>
              {renderMobileMeta && <div className="flex-shrink-0">{renderMobileMeta(row)}</div>}
            </div>
            {mobileColumns.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/5">
                {mobileColumns.map((col) => (
                  <div key={col.key}>
                    <p className="text-[9px] text-zinc-600 uppercase tracking-wider font-sans">{col.label}</p>
                    <div className="text-xs text-zinc-300 mt-0.5">{col.render(row)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
