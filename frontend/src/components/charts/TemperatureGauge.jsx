import React from "react";

/**
 * Multi-colored spectrum thermal gauge for environmental temperature.
 */
export default function TemperatureGauge({ temperature }) {
  const numericTemperature = Number(temperature);

  const pct = Number.isFinite(numericTemperature)
    ? Math.min(100, Math.max(0, ((numericTemperature - 10) / 30) * 100))
    : 0;

  return (
    <div className="flex h-full w-full items-center">
      <div className="relative h-[7px] w-full rounded-full">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "linear-gradient(90deg,#1976D2,#18BFC1,#9DDC67,#F2A93B,#F59E0B)",
          }}
        />

        <span
          className="absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-[var(--surface-card)] transition-all duration-700"
          style={{
            left: `calc(${pct}% - 9px)`,
            border: "2px solid var(--status-warning)",
            boxShadow: "var(--shadow-card)",
          }}
        />
      </div>
    </div>
  );
}
