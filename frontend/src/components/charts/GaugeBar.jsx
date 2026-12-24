import React from "react";

/**
 * Linear horizontal progress gauge for percentages (e.g. SpO2, battery).
 */
export default function GaugeBar({ pct = 0, color }) {
  const value = Math.min(Math.max(Number(pct) || 0, 0), 100);

  return (
    <div className="flex h-full w-full items-center">
      <div className="relative h-[7px] w-full rounded-full bg-[var(--surface-elevated)]">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
          style={{ width: `${value}%`, background: color }}
        />

        <span
          className="absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-[var(--surface-card)] transition-all duration-700"
          style={{
            left: `calc(${value}% - 9px)`,
            border: `2px solid ${color}`,
            boxShadow: "var(--shadow-card)",
          }}
        />
      </div>
    </div>
  );
}
