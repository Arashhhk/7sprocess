"use client";

import { useEffect, useState } from "react";
import { Field, Select, TextInput } from "@/components/admin/FormField";

/**
 * Editor for a product/Making item's ingredient consumption ("use"
 * mapping) -- how much of which OTHER product this item consumes from
 * inventory when one unit is sold. Shared between Admin > Menu and
 * Admin > Making, since both save the exact same underlying shape
 * (see models/Product.js#use, models/MakingItem.js#use):
 *   [{ "Coffee": 1 }, { "Milk": 2 }]
 *
 * Internally represented as an editable array of { name, amount } rows
 * for a normal form UX, converted to/from that storage shape at the
 * boundary (see toRows/toUseArray below) so the parent form never has to
 * deal with the awkward single-key-object array itself.
 */

export function toRows(useArray) {
  if (!Array.isArray(useArray)) return [];
  return useArray.flatMap((entry) =>
    Object.entries(entry || {}).map(([name, amount]) => ({ name, amount }))
  );
}

export function toUseArray(rows) {
  // Merge duplicate ingredient selections (e.g. "+ Add ingredient" clicked
  // a few times before changing the default selection) by SUMMING their
  // amounts into one entry per unique ingredient -- otherwise the same
  // ingredient could end up deducted once per duplicate row instead of
  // once for its true total amount.
  const totals = new Map();
  for (const r of rows) {
    if (!r.name || r.amount === "" || r.amount === null) continue;
    const amount = Number(r.amount);
    totals.set(r.name, (totals.get(r.name) || 0) + amount);
  }
  return [...totals.entries()].map(([name, amount]) => ({ [name]: amount }));
}

export default function UseIngredientsEditor({ rows, onChange, ingredientOptions }) {
  const usedNames = new Set(rows.map((r) => r.name).filter(Boolean));

  const addRow = () => {
    const nextAvailable = ingredientOptions.find((opt) => !usedNames.has(opt.value));
    onChange([...rows, { name: nextAvailable?.value || "", amount: 1 }]);
  };
  const removeRow = (idx) => onChange(rows.filter((_, i) => i !== idx));
  const updateRow = (idx, patch) => onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  return (
    <Field
      label="Ingredients consumed (inventory)"
      hint="How much of each existing inventory item this uses up per unit sold. Required -- at least one."
    >
      <div className="space-y-2">
        {rows.map((row, idx) => {
          // Each row can pick any ingredient NOT already chosen in another
          // row, plus whatever it currently has selected (so its own
          // current choice always still shows up as an option).
          const availableForThisRow = ingredientOptions.filter(
            (opt) => opt.value === row.name || !usedNames.has(opt.value)
          );
          return (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1">
                <Select
                  value={row.name}
                  onChange={(e) => updateRow(idx, { name: e.target.value })}
                  options={[{ value: "", label: "Select ingredient" }, ...availableForThisRow]}
                />
              </div>
              <div className="w-24">
                <TextInput
                  type="number"
                  min="0"
                  step="any"
                  value={row.amount}
                  onChange={(e) => updateRow(idx, { amount: e.target.value })}
                  placeholder="Qty"
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="px-2 py-2 text-zinc-500 hover:text-red-400 transition-colors text-xs flex-shrink-0"
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={addRow}
          disabled={!ingredientOptions.length}
          className="text-[10px] text-[#d4b38a] uppercase tracking-wider hover:text-[#d4b38a]/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Add ingredient
        </button>
        {!ingredientOptions.length && (
          <p className="text-[11px] text-zinc-600">No inventory items exist yet — create one in Admin &gt; Inventory first.</p>
        )}
      </div>
    </Field>
  );
}
