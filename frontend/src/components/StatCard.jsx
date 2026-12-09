import React from "react";
import { TbArrowRight, TbClock } from "react-icons/tb";
import useUpdatedTime from "../hooks/useUpdatedTime";
import { useTheme } from "../context/ThemeContext";
import MiniStats from "./common/MiniStats";
import { LineTrace, BarTrace, GaugeBar, TemperatureGauge } from "./charts";

/* =======================================================
 * Sensor Visual Styles (Theme-Adaptive & Subtle Glows)
 * ======================================================= */
const STATUS_COLORS = {
  dark: {
    live: {
      text: "oklch(0.96 0.16 155)",
      bg: "oklch(0.24 0.10 155)",
      border: "oklch(0.60 0.18 155)",
      dot: "oklch(0.85 0.22 155)",
    },
    normal: {
      text: "oklch(0.96 0.16 155)",
      bg: "oklch(0.24 0.10 155)",
      border: "oklch(0.60 0.18 155)",
      dot: "oklch(0.85 0.22 155)",
    },
    optimal: {
      text: "oklch(0.96 0.16 155)",
      bg: "oklch(0.24 0.10 155)",
      border: "oklch(0.60 0.18 155)",
      dot: "oklch(0.85 0.22 155)",
    },
    nominal: {
      text: "oklch(0.96 0.16 155)",
      bg: "oklch(0.24 0.10 155)",
      border: "oklch(0.60 0.18 155)",
      dot: "oklch(0.85 0.22 155)",
    },
    mild: {
      text: "oklch(0.96 0.16 70)",
      bg: "oklch(0.26 0.10 70)",
      border: "oklch(0.65 0.18 70)",
      dot: "oklch(0.88 0.20 70)",
    },
    warning: {
      text: "oklch(0.96 0.16 70)",
      bg: "oklch(0.26 0.10 70)",
      border: "oklch(0.65 0.18 70)",
      dot: "oklch(0.88 0.20 70)",
    },
    alert: {
      text: "oklch(0.96 0.20 25)",
      bg: "oklch(0.26 0.12 25)",
      border: "oklch(0.65 0.22 25)",
      dot: "oklch(0.88 0.24 25)",
    },
    sos: {
      text: "oklch(0.96 0.20 25)",
      bg: "oklch(0.26 0.12 25)",
      border: "oklch(0.65 0.22 25)",
      dot: "oklch(0.88 0.24 25)",
    },
    low: {
      text: "oklch(0.96 0.16 70)",
      bg: "oklch(0.26 0.10 70)",
      border: "oklch(0.65 0.18 70)",
      dot: "oklch(0.88 0.20 70)",
    },
    high: {
      text: "oklch(0.96 0.20 25)",
      bg: "oklch(0.26 0.12 25)",
      border: "oklch(0.65 0.22 25)",
      dot: "oklch(0.88 0.24 25)",
    },
    cold: {
      text: "oklch(0.96 0.14 230)",
      bg: "oklch(0.24 0.10 230)",
      border: "oklch(0.65 0.16 230)",
      dot: "oklch(0.85 0.18 230)",
    },
    humid: {
      text: "oklch(0.96 0.16 70)",
      bg: "oklch(0.26 0.10 70)",
      border: "oklch(0.65 0.18 70)",
      dot: "oklch(0.88 0.18 70)",
    },
    dry: {
      text: "oklch(0.96 0.16 70)",
      bg: "oklch(0.26 0.10 70)",
      border: "oklch(0.65 0.18 70)",
      dot: "oklch(0.88 0.18 70)",
    },
    standby: {
      text: "oklch(0.92 0.04 250)",
      bg: "oklch(0.22 0.04 250)",
      border: "oklch(0.45 0.06 250)",
      dot: "oklch(0.70 0.04 250)",
    },
  },
  light: {
    live: {
      text: "oklch(0.24 0.18 155)",
      bg: "oklch(0.92 0.10 155 / 0.95)",
      border: "oklch(0.45 0.18 155 / 0.55)",
      dot: "oklch(0.38 0.22 155)",
    },
    normal: {
      text: "oklch(0.24 0.18 155)",
      bg: "oklch(0.92 0.10 155 / 0.95)",
      border: "oklch(0.45 0.18 155 / 0.55)",
      dot: "oklch(0.38 0.22 155)",
    },
    optimal: {
      text: "oklch(0.24 0.18 155)",
      bg: "oklch(0.92 0.10 155 / 0.95)",
      border: "oklch(0.45 0.18 155 / 0.55)",
      dot: "oklch(0.38 0.22 155)",
    },
    nominal: {
      text: "oklch(0.24 0.18 155)",
      bg: "oklch(0.92 0.10 155 / 0.95)",
      border: "oklch(0.45 0.18 155 / 0.55)",
      dot: "oklch(0.38 0.22 155)",
    },
    mild: {
      text: "oklch(0.28 0.18 65)",
      bg: "oklch(0.92 0.12 65 / 0.95)",
      border: "oklch(0.48 0.18 65 / 0.55)",
      dot: "oklch(0.42 0.20 65)",
    },
    warning: {
      text: "oklch(0.28 0.18 65)",
      bg: "oklch(0.92 0.12 65 / 0.95)",
      border: "oklch(0.48 0.18 65 / 0.55)",
      dot: "oklch(0.42 0.20 65)",
    },
    alert: {
      text: "oklch(0.26 0.24 25)",
      bg: "oklch(0.92 0.11 25 / 0.95)",
      border: "oklch(0.48 0.24 25 / 0.55)",
      dot: "oklch(0.38 0.24 25)",
    },
    sos: {
      text: "oklch(0.26 0.24 25)",
      bg: "oklch(0.92 0.11 25 / 0.95)",
      border: "oklch(0.48 0.24 25 / 0.55)",
      dot: "oklch(0.38 0.24 25)",
    },
    low: {
      text: "oklch(0.28 0.18 65)",
      bg: "oklch(0.92 0.12 65 / 0.95)",
      border: "oklch(0.48 0.18 65 / 0.55)",
      dot: "oklch(0.42 0.20 65)",
    },
    high: {
      text: "oklch(0.26 0.24 25)",
      bg: "oklch(0.92 0.11 25 / 0.95)",
      border: "oklch(0.48 0.24 25 / 0.55)",
      dot: "oklch(0.38 0.24 25)",
    },
    cold: {
      text: "oklch(0.24 0.16 230)",
      bg: "oklch(0.92 0.10 230 / 0.95)",
      border: "oklch(0.45 0.16 230 / 0.55)",
      dot: "oklch(0.35 0.18 230)",
    },
    humid: {
      text: "oklch(0.28 0.18 65)",
      bg: "oklch(0.92 0.12 65 / 0.95)",
      border: "oklch(0.48 0.18 65 / 0.55)",
      dot: "oklch(0.42 0.20 65)",
    },
    dry: {
      text: "oklch(0.28 0.18 65)",
      bg: "oklch(0.92 0.12 65 / 0.95)",
      border: "oklch(0.48 0.18 65 / 0.55)",
      dot: "oklch(0.42 0.20 65)",
    },
    standby: {
      text: "oklch(0.28 0.04 250)",
      bg: "var(--surface-elevated)",
      border: "var(--border-default)",
      dot: "oklch(0.38 0.04 250)",
    },
  },
};

export const SENSOR_STYLES = {
  heart: {
    color: "oklch(0.55 0.24 25)",
    darkColor: "oklch(0.75 0.19 25)",
    lightBorder: "oklch(0.88 0.02 25)",
    darkBorder: "oklch(0.30 0.03 25)",
  },
  oxygen: {
    color: "oklch(0.58 0.18 165)",
    darkColor: "oklch(0.76 0.16 165)",
    lightBorder: "oklch(0.88 0.02 165)",
    darkBorder: "oklch(0.30 0.03 165)",
  },
  temperature: {
    color: "oklch(0.65 0.18 60)",
    darkColor: "oklch(0.78 0.16 60)",
    lightBorder: "oklch(0.88 0.02 60)",
    darkBorder: "oklch(0.30 0.03 60)",
  },
  humidity: {
    color: "oklch(0.60 0.18 235)",
    darkColor: "oklch(0.76 0.16 235)",
    lightBorder: "oklch(0.88 0.02 235)",
    darkBorder: "oklch(0.30 0.03 235)",
  },
  pressure: {
    color: "oklch(0.58 0.20 285)",
    darkColor: "oklch(0.76 0.18 285)",
    lightBorder: "oklch(0.88 0.02 285)",
    darkBorder: "oklch(0.30 0.03 285)",
  },
};

/**
 * Reusable Telemetry StatCard component.
 * Fully theme-adaptive: high contrast in both Light and Dark modes.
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
  compact = false,
  onInspect,
}) {
  const style = SENSOR_STYLES[iconType] || SENSOR_STYLES.oxygen;
  const updatedText = useUpdatedTime(updatedAt);
  const displayStatus = status || (value !== "--" ? "Nominal" : "Standby");

  let isDark = false;
  try {
    const themeContext = useTheme();
    isDark = themeContext ? themeContext.isDark : false;
  } catch {
    isDark =
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");
  }

  const statusThemeKey = isDark ? "dark" : "light";
  const statusKey = String(displayStatus || "").toLowerCase();
  const statusPalette = STATUS_COLORS[statusThemeKey] || STATUS_COLORS.light;
  const statusStyle = statusPalette[statusKey] || statusPalette.normal;

  const iconBoxBg = isDark ? "oklch(1 0 0 / 0.06)" : "var(--surface-elevated)";
  const iconBoxBorder = isDark
    ? "oklch(1 0 0 / 0.12)"
    : style.lightBorder;
  const iconColor = isDark ? (style.darkColor || style.color) : style.color;
  const currentBorder = isDark ? style.darkBorder : style.lightBorder;

  if (compact) {
    return (
      <button
        type="button"
        onClick={onInspect}
        aria-label={`Inspect ${label} chart and stats`}
        className="group flex h-full w-full min-w-0 flex-col justify-between rounded-[var(--card-radius)] border p-3.5 text-left transition-colors duration-150 hover:border-teal-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] cursor-pointer"
        style={{
          background: "var(--surface-card)",
          borderColor: currentBorder,
          boxShadow: "var(--shadow-card)",
        }}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors"
              style={{
                background: iconBoxBg,
                borderColor: iconBoxBorder,
                color: iconColor,
              }}
            >
              {icon}
            </div>
            <span className="truncate text-[11px] font-bold tracking-wider text-[var(--color-text)] uppercase font-mono">
              {label}
            </span>
          </div>

          <span
            className="shrink-0 flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono border"
            style={{
              background: statusStyle.bg,
              borderColor: statusStyle.border,
              color: statusStyle.text,
            }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: statusStyle.dot }}
            />
            <span>{displayStatus}</span>
          </span>
        </div>

        <div className="my-2.5 flex items-baseline gap-1.5">
          <span
            key={value}
            className="animate-telemetry-flash text-2xl sm:text-3xl font-black leading-none tracking-tight tabular-nums text-[var(--color-text)]"
          >
            {value}
          </span>
          {unit && (
            <span className="text-xs font-semibold font-mono text-[var(--color-text-secondary)]">
              {unit}
            </span>
          )}
        </div>

        <div className="flex w-full items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2 text-[11px] font-medium text-[var(--color-text-muted)] font-mono">
          <span className="truncate">
            {updatedText ? `Updated ${updatedText}` : "Live telemetry"}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-teal-600 dark:text-teal-400 transition-transform group-hover:translate-x-0.5">
            <span>Details</span>
            <TbArrowRight className="h-3 w-3" strokeWidth={2} />
          </span>
        </div>
      </button>
    );
  }

  return (
    <article
      className="group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-[var(--card-radius)] border p-4 transition-colors duration-200 hover:border-teal-500/60"
      style={{
        background: "var(--surface-card)",
        borderColor: currentBorder,
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="relative z-10">
        {/* Metric Title, Icon & Status Flag */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors duration-200"
              style={{
                background: iconBoxBg,
                borderColor: iconBoxBorder,
                color: iconColor,
              }}
            >
              {icon}
            </div>

            <span className="truncate text-xs font-bold tracking-wider text-[var(--color-text)] uppercase font-mono">
              {label}
            </span>
          </div>

          {/* Status Tag */}
          <span
            className="shrink-0 flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono border"
            style={{
              background: statusStyle.bg,
              borderColor: statusStyle.border,
              color: statusStyle.text,
            }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: statusStyle.dot }}
            />
            <span>{displayStatus}</span>
          </span>
        </div>

        {/* Current Big Metric Value */}
        <div className="mb-3 flex min-h-[38px] items-baseline gap-1.5">
          <span
            key={value}
            className="animate-telemetry-flash text-3xl font-black leading-none tracking-tight tabular-nums text-[var(--color-text)]"
          >
            {value}
          </span>

          {unit && (
            <span className="text-xs font-semibold font-mono text-[var(--color-text-secondary)]">
              {unit}
            </span>
          )}
        </div>

        {/* Clean Chart Area */}
        <div className="mb-2.5 flex h-[82px] w-full flex-col justify-center overflow-hidden">
          {variant === "ppg" && (
            <LineTrace
              color={isDark ? style.darkColor : style.color}
              samples={signal}
              sensorType="heart"
              emptyText="Waiting for pulse data..."
            />
          )}

          {variant === "line" && (
            <LineTrace
              color={isDark ? style.darkColor : style.color}
              samples={signal}
            />
          )}

          {variant === "bars" && (
            <BarTrace
              color={isDark ? style.darkColor : style.color}
              samples={signal}
              emptyText="Waiting for humidity data..."
            />
          )}

          {variant === "gauge" && (
            <GaugeBar
              pct={gaugePct}
              color={isDark ? style.darkColor : style.color}
            />
          )}
          {variant === "tempGauge" && <TemperatureGauge temperature={value} />}
          {variant === "pressure" && (
            <LineTrace
              color={isDark ? style.darkColor : style.color}
              samples={signal}
              sensorType="pressure"
              emptyText="Waiting for pressure data..."
            />
          )}

          {variant === "plain" && <div className="h-[86px]" />}
        </div>

        {/* Normal Range Reference Caption */}
        {normalRange && (
          <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)] font-mono">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--status-optimal)]" />

            <span className="truncate">{normalRange}</span>
          </div>
        )}
      </div>

      <div className="relative z-10">
        {/* Min / Avg / Peak Summary */}
        <div className="mt-auto">
          <MiniStats items={miniStats} />
        </div>

        {/* Relative Updated Timestamp */}
        {updatedText && (
          <div className="mt-2 flex items-center gap-1.5 border-t border-[var(--border-default)] pt-2 text-[11px] font-medium text-[var(--color-text-muted)] font-mono">
            <TbClock className="text-xs" strokeWidth={1.85} />
            <span>Last seen {updatedText}</span>
          </div>
        )}
      </div>
    </article>
  );
}
