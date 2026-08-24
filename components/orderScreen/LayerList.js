/**
 * Full per-cup layer breakdown for a custom drink, bottom -> top exactly
 * as configured in Making (Cart/Order `layers: [{ layer, item, price }]`).
 * Shared between the Order Screen card and the printed receipt so both
 * surfaces show identical, complete information -- staff must be able to
 * physically assemble the drink from either one.
 */
export default function LayerList({ layers, dense = false }) {
  if (!layers || !layers.length) return null;
  const sorted = [...layers].sort((a, b) => a.layer - b.layer);

  return (
    <ol className={dense ? "text-[10px] text-zinc-400 mt-1 space-y-0.5" : "text-xs text-zinc-300 mt-1.5 space-y-1"}>
      {sorted.map((l, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span className={dense ? "text-[#d4b38a]" : "text-[#d4b38a] tit"}>#{l.layer}</span>
          <span>{l.item}</span>
        </li>
      ))}
    </ol>
  );
}
