import React from "react";

/**
 * Reusable 3-column statistical summary component (e.g. Min, Avg, Peak).
 *
 * @param {object} props
 * @param {Array<[string, string|number]>} props.items - Array of [label, value] tuples
 */
export default function MiniStats({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div className="grid grid-cols-3 border-t border-[var(--border-default)] pt-3">
      {items.map(([label, value], index) => (
        <div
          key={`${label}-${index}`}
          className={`min-w-0 ${
            index > 0 ? "border-l border-[var(--border-default)] pl-1.5" : ""
          }`}
        >
          <div
            className="truncate text-[13px] font-bold leading-5 tabular-nums text-[var(--text-primary)]"
            title={String(value)}
          >
            {value}
          </div>

          <div className="mt-0.5 truncate text-[10px] font-medium leading-4 text-[var(--text-secondary)]">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
