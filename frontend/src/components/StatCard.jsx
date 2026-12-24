import React from "react";
import { IoTimeOutline } from "react-icons/io5";
import useUpdatedTime from "../hooks/useUpdatedTime";
import MiniStats from "./common/MiniStats";
import { LineTrace, BarTrace, GaugeBar, TemperatureGauge } from "./charts";

/* =======================================================
 * Sensor Visual Styles (Bound to Semantic Design Tokens)
 * ======================================================= */
const STATUS_COLORS = {
  live: "var(--status-optimal)",
  normal: "var(--status-optimal)",
  mild: "var(--status-warning)",
  warning: "var(--status-warning)",
  alert: "var(--status-sos)",
};

const STATUS_TEXT_COLORS = {
  live: "var(--text-success)",
  normal: "var(--text-success)",
  mild: "var(--text-warning)",
  warning: "var(--text-warning)",
  alert: "var(--text-error)",
};

const STYLES = {
  heart: {
    bg: "var(--surface-error)",
    color: "var(--action-destructive)",
  },
  oxygen: {
    bg: "var(--surface-accent)",
    color: "var(--status-optimal)",
  },
  temperature: {
    bg: "var(--surface-warning)",
    color: "var(--status-warning)",
  },
  humidity: {
    bg: "rgba(56, 189, 248, 0.12)",
    color: "var(--status-info)",
  },
  pressure: {
    bg: "rgba(56, 189, 248, 0.12)",
    color: "var(--status-info)",
  },
};

/**
 * Reusable Telemetry StatCard component.
 * Displays real-time metric value, trend visual, status pill, normal range, and mini statistics.
 */
export default function StatCard({
  icon,
  iconType,
  label,
  value,
  unit,
  status,
  statusColor = "var(--status-optimal)",
  variant = "plain",
  gaugePct = 0,
  miniStats = [],
  signal = [],
  normalRange,
  updatedAt,
}) {
  const style = STYLES[iconType] || STYLES.oxygen;
  const updatedText = useUpdatedTime(updatedAt);
  const statusKey = String(status || "").toLowerCase();
  const resolvedStatusColor = STATUS_COLORS[statusKey] || statusColor;
  const resolvedStatusText = STATUS_TEXT_COLORS[statusKey] || "var(--text-secondary)";
  const chartVariant = ["ppg", "line", "bars", "pressure"].includes(variant);

  return (
    <article className="flex min-w-0 flex-col rounded-[20px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)]">
      {/* Title + Status */}
      <div className="flex items-center justify-between gap-1.5">
        <span className="min-w-0 truncate text-[10px] font-bold uppercase leading-4 tracking-[0.06em] text-[var(--text-secondary)]">
          {label}
        </span>

        {status && (
          <span
            className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase leading-3 tracking-[0.06em]"
            style={{
              background: `color-mix(in srgb, ${resolvedStatusColor} 14%, transparent)`,
              color: resolvedStatusText,
            }}
          >
            {status}
          </span>
        )}
      </div>

      {/* Icon + Current Value */}
      <div className="mt-3 flex items-center gap-2">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] [&>svg]:h-4 [&>svg]:w-4"
          style={{ background: style.bg }}
        >
          {icon}
        </span>

        <div className="flex min-w-0 flex-1 items-baseline gap-1">
          <span className="text-[24px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[var(--text-primary)] 2xl:text-[28px]">
            {value}
          </span>

          {unit && (
            <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-[var(--text-secondary)]">
              {unit}
            </span>
          )}
        </div>
      </div>

      {/* Sensor Visual */}
      <div className={chartVariant ? "mt-3 h-[86px]" : "mt-3 flex h-[56px] items-center"}>
        {variant === "ppg" && (
          <LineTrace
            color={style.color}
            samples={signal}
            sensorType="heart"
            emptyText="Waiting for pulse data..."
          />
        )}

        {variant === "line" && (
          <LineTrace color={style.color} samples={signal} />
        )}

        {variant === "bars" && (
          <BarTrace
            color={style.color}
            samples={signal}
            emptyText="Waiting for humidity data..."
          />
        )}

        {variant === "gauge" && <GaugeBar pct={gaugePct} color={style.color} />}
        {variant === "tempGauge" && <TemperatureGauge temperature={value} />}
        {variant === "pressure" && (
          <LineTrace
            color={style.color}
            samples={signal}
            sensorType="pressure"
            emptyText="Waiting for pressure data..."
          />
        )}
      </div>

      {/* Normal Range Indicator */}
      {normalRange && (
        <div className="mt-2 flex items-start gap-1.5">
          <span
            aria-hidden="true"
            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--status-optimal)]"
          />

          <span className="text-[11px] font-medium leading-4 text-[var(--text-secondary)]">
            {normalRange}
          </span>
        </div>
      )}

      {/* Min / Avg / Peak Summary */}
      <div className="mt-auto pt-3">
        <MiniStats items={miniStats} />
      </div>

      {/* Relative Updated Timestamp */}
      {updatedText && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-[var(--border-default)] pt-2.5 text-[11px] font-medium text-[var(--text-muted)]">
          <IoTimeOutline aria-hidden="true" size={13} />
          <span>Last seen {updatedText}</span>
        </div>
      )}
    </article>
  );
}
