import React from "react";

/**
 * Reusable 3-column statistical summary component (e.g. Min, Avg, Peak).
 * Fully theme-adaptive: high contrast across light & dark themes.
 *
 * @param {object} props
 * @param {Array<[string, string|number]>} props.items - Array of [label, value] tuples
 */
export default function MiniStats({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div className="grid grid-cols-3 border-t border-[var(--border-default)] pt-2.5">
      {items.map(([label, value], index) => (
        <div
          key={`${label}-${index}`}
          className={`min-w-0 text-center ${
            index > 0 ? "border-l border-[var(--border-default)]" : ""
          } px-1.5`}
        >
          <div className="truncate font-mono text-xs font-bold tabular-nums text-[var(--color-text)] sm:text-sm">
            {value}
          </div>

          <div className="mt-0.5 truncate font-mono text-[9px] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
