import React from "react";
import { IoTimeOutline } from "react-icons/io5";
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
      bg: "#ffffff",
      border: "oklch(0.20 0.01 240 / 0.22)",
      dot: "oklch(0.38 0.04 250)",
    },
  },
};

const STYLES = {
  heart: {
    color: "oklch(0.55 0.24 25)",
    darkColor: "oklch(0.75 0.19 25)",
    lightBg:
      "linear-gradient(180deg, oklch(0.985 0.015 25) 0%, #ffffff 32%, #ffffff 100%)",
    darkBg:
      "linear-gradient(180deg, #161a29 0%, #0f172a 45%, #0b0f19 100%)",
    dropletColor: "oklch(0.58 0.22 25)",
    dropletDeep: "oklch(0.40 0.24 25)",
    dropletDarkBase: "#0f172a",
    dropletDarkRim: "oklch(0.70 0.14 25 / 0.50)",
    lightHairline:
      "linear-gradient(90deg, transparent, oklch(0.55 0.24 25 / 0.40), transparent)",
    darkHairline:
      "linear-gradient(90deg, transparent, oklch(0.75 0.19 25 / 0.60), transparent)",
    lightBorder: "oklch(0.88 0.02 25)",
    darkBorder: "oklch(0.30 0.03 25)",
    lightShadow:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -2px rgba(15, 23, 42, 0.06)",
    darkShadow:
      "0 4px 16px -2px rgba(0, 0, 0, 0.50), 0 10px 24px -4px rgba(0, 0, 0, 0.60)",
  },
  oxygen: {
    color: "oklch(0.58 0.18 165)",
    darkColor: "oklch(0.76 0.16 165)",
    lightBg:
      "linear-gradient(180deg, oklch(0.985 0.015 165) 0%, #ffffff 32%, #ffffff 100%)",
    darkBg:
      "linear-gradient(180deg, #10222a 0%, #0f172a 45%, #0b0f19 100%)",
    dropletColor: "oklch(0.56 0.18 165)",
    dropletDeep: "oklch(0.38 0.18 165)",
    dropletDarkBase: "#0f172a",
    dropletDarkRim: "oklch(0.70 0.12 165 / 0.50)",
    lightHairline:
      "linear-gradient(90deg, transparent, oklch(0.58 0.18 165 / 0.40), transparent)",
    darkHairline:
      "linear-gradient(90deg, transparent, oklch(0.76 0.16 165 / 0.60), transparent)",
    lightBorder: "oklch(0.88 0.02 165)",
    darkBorder: "oklch(0.30 0.03 165)",
    lightShadow:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -2px rgba(15, 23, 42, 0.06)",
    darkShadow:
      "0 4px 16px -2px rgba(0, 0, 0, 0.50), 0 10px 24px -4px rgba(0, 0, 0, 0.60)",
  },
  temperature: {
    color: "oklch(0.65 0.18 60)",
    darkColor: "oklch(0.78 0.16 60)",
    lightBg:
      "linear-gradient(180deg, oklch(0.985 0.015 60) 0%, #ffffff 32%, #ffffff 100%)",
    darkBg:
      "linear-gradient(180deg, #1c1c24 0%, #0f172a 45%, #0b0f19 100%)",
    dropletColor: "oklch(0.60 0.18 60)",
    dropletDeep: "oklch(0.42 0.18 60)",
    dropletDarkBase: "#0f172a",
    dropletDarkRim: "oklch(0.70 0.12 60 / 0.50)",
    lightHairline:
      "linear-gradient(90deg, transparent, oklch(0.65 0.18 60 / 0.40), transparent)",
    darkHairline:
      "linear-gradient(90deg, transparent, oklch(0.78 0.16 60 / 0.60), transparent)",
    lightBorder: "oklch(0.88 0.02 60)",
    darkBorder: "oklch(0.30 0.03 60)",
    lightShadow:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -2px rgba(15, 23, 42, 0.06)",
    darkShadow:
      "0 4px 16px -2px rgba(0, 0, 0, 0.50), 0 10px 24px -4px rgba(0, 0, 0, 0.60)",
  },
  humidity: {
    color: "oklch(0.60 0.18 235)",
    darkColor: "oklch(0.76 0.16 235)",
    lightBg:
      "linear-gradient(180deg, oklch(0.985 0.015 235) 0%, #ffffff 32%, #ffffff 100%)",
    darkBg:
      "linear-gradient(180deg, #111e2e 0%, #0f172a 45%, #0b0f19 100%)",
    dropletColor: "oklch(0.58 0.18 235)",
    dropletDeep: "oklch(0.40 0.18 235)",
    dropletDarkBase: "#0f172a",
    dropletDarkRim: "oklch(0.70 0.12 235 / 0.50)",
    lightHairline:
      "linear-gradient(90deg, transparent, oklch(0.60 0.18 235 / 0.40), transparent)",
    darkHairline:
      "linear-gradient(90deg, transparent, oklch(0.76 0.16 235 / 0.60), transparent)",
    lightBorder: "oklch(0.88 0.02 235)",
    darkBorder: "oklch(0.30 0.03 235)",
    lightShadow:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -2px rgba(15, 23, 42, 0.06)",
    darkShadow:
      "0 4px 16px -2px rgba(0, 0, 0, 0.50), 0 10px 24px -4px rgba(0, 0, 0, 0.60)",
  },
  pressure: {
    color: "oklch(0.58 0.20 285)",
    darkColor: "oklch(0.76 0.18 285)",
    lightBg:
      "linear-gradient(180deg, oklch(0.985 0.015 285) 0%, #ffffff 32%, #ffffff 100%)",
    darkBg:
      "linear-gradient(180deg, #17182c 0%, #0f172a 45%, #0b0f19 100%)",
    dropletColor: "oklch(0.54 0.20 285)",
    dropletDeep: "oklch(0.38 0.20 285)",
    dropletDarkBase: "#0f172a",
    dropletDarkRim: "oklch(0.70 0.12 285 / 0.50)",
    lightHairline:
      "linear-gradient(90deg, transparent, oklch(0.58 0.20 285 / 0.40), transparent)",
    darkHairline:
      "linear-gradient(90deg, transparent, oklch(0.76 0.18 285 / 0.60), transparent)",
    lightBorder: "oklch(0.88 0.02 285)",
    darkBorder: "oklch(0.30 0.03 285)",
    lightShadow:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -2px rgba(15, 23, 42, 0.06)",
    darkShadow:
      "0 4px 16px -2px rgba(0, 0, 0, 0.50), 0 10px 24px -4px rgba(0, 0, 0, 0.60)",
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
}) {
  const style = STYLES[iconType] || STYLES.oxygen;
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

  const iconBoxBg = isDark ? "oklch(1 0 0 / 0.08)" : "#ffffff";
  const iconBoxBorder = isDark
    ? "oklch(1 0 0 / 0.16)"
    : style.lightBorder;
  const iconBoxShadow = isDark
    ? "inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 2px 6px rgba(0, 0, 0, 0.35)"
    : "0 2px 8px -1px rgba(0, 0, 0, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.95)";
  const iconColor = isDark ? (style.darkColor || style.color) : style.color;

  const currentBorder = isDark ? style.darkBorder : style.lightBorder;
  const currentHairline = isDark ? style.darkHairline : style.lightHairline;
  const currentCardBg = isDark ? style.darkBg : style.lightBg;
  const currentCardShadow = isDark ? style.darkShadow : style.lightShadow;

  const currentDropletGradient = isDark
    ? `radial-gradient(circle at 35% 30%, #ffffff 0%, ${style.darkColor} 30%, ${style.dropletColor} 70%, ${style.dropletDeep} 100%)`
    : `radial-gradient(circle at 35% 30%, #ffffff 0%, oklch(0.96 0.04 165) 15%, ${style.dropletColor} 65%, ${style.dropletDeep} 100%)`;

  const currentDropletShadow = isDark
    ? `inset 0 1.5px 3px rgba(255,255,255,0.90), inset 0 -3px 6px ${style.dropletDeep}, 0 6px 16px -2px rgba(0,0,0,0.70), 0 0 12px ${style.dropletDarkRim}`
    : `inset 0 2px 4px rgba(255,255,255,0.98), inset 0 -3px 6px ${style.dropletDeep}, 0 4px 12px rgba(15,23,42,0.10)`;

  const currentSatelliteGradient = isDark
    ? `radial-gradient(circle at 35% 30%, #ffffff 0%, ${style.darkColor} 35%, ${style.dropletDeep} 100%)`
    : `radial-gradient(circle at 35% 30%, #ffffff 0%, ${style.dropletColor} 65%, ${style.dropletDeep} 100%)`;

  const currentMicroGradient = isDark
    ? `radial-gradient(circle at 35% 30%, #ffffff 0%, ${style.darkColor} 45%, ${style.dropletDeep} 100%)`
    : `radial-gradient(circle at 35% 30%, #ffffff 0%, ${style.dropletColor} 70%, ${style.dropletDeep} 100%)`;

  const currentRipple1Border = isDark
    ? `1.5px solid ${style.dropletDarkRim}`
    : "1.5px solid rgba(15, 23, 42, 0.08)";
  const currentRipple1Shadow = isDark
    ? `0 0 14px ${style.dropletDarkRim}`
    : "0 0 12px rgba(0, 0, 0, 0.03)";

  const currentRipple2Border = isDark
    ? `1px solid ${style.dropletDarkRim}`
    : "1px solid rgba(15, 23, 42, 0.05)";
  const currentRipple2Shadow = isDark
    ? `0 0 8px ${style.dropletDarkRim}`
    : "0 0 8px rgba(0, 0, 0, 0.02)";

  return (
    <article
      className="group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-1 hover:border-teal-400 dark:hover:border-teal-400 hover:shadow-2xl"
      style={{
        background: currentCardBg,
        borderColor: currentBorder,
        boxShadow: currentCardShadow,
      }}
    >
      {/* Signature Circular Dew Drop & Tactile Ripple Layer */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        aria-hidden="true"
      >
        {/* Ripple Wave 1 */}
        <div
          className="absolute top-2 right-2 h-44 w-44 rounded-full pointer-events-none transition-opacity duration-300"
          style={{
            border: currentRipple1Border,
            boxShadow: currentRipple1Shadow,
            opacity: isDark ? 0.80 : 0.85,
          }}
        />

        {/* Ripple Wave 2 */}
        <div
          className="absolute -top-4 -right-4 h-64 w-64 rounded-full pointer-events-none transition-opacity duration-300"
          style={{
            border: currentRipple2Border,
            boxShadow: currentRipple2Shadow,
            opacity: isDark ? 0.60 : 0.65,
          }}
        />

        {/* Primary 3D Circular Dew Drop */}
        <div
          className="absolute top-9 right-4 h-9 w-9 rounded-full transition-transform duration-300"
          style={{
            borderRadius: "50%",
            background: currentDropletGradient,
            boxShadow: currentDropletShadow,
          }}
        >
          {/* Specular White Gleam */}
          <div
            className="absolute top-1 left-1.5 h-2 w-3.5 rounded-full rotate-[-35deg]"
            style={{
              background: "#ffffff",
              filter: "blur(0.2px)",
            }}
          />
        </div>

        {/* Secondary Circular Dew Drop (Satellite drop) */}
        <div
          className="absolute top-3 right-28 h-5 w-5 rounded-full"
          style={{
            borderRadius: "50%",
            background: currentSatelliteGradient,
            boxShadow: isDark
              ? `inset 0 1px 2px #ffffff, inset 0 -1.5px 3px ${style.dropletDeep}, 0 3px 8px -1px rgba(0,0,0,0.50), 0 0 6px ${style.dropletDarkRim}`
              : `inset 0 1.5px 3px #ffffff, inset 0 -2px 4px ${style.dropletDeep}, 0 3px 8px -1px rgba(15,23,42,0.15), 0 1px 4px ${style.dropletColor}`,
          }}
        >
          <div
            className="absolute top-0.5 left-1 h-1 w-1.5 rounded-full rotate-[-30deg]"
            style={{
              background: "#ffffff",
            }}
          />
        </div>

        {/* Micro Bead Dew Drop 3 */}
        <div
          className="absolute top-14 right-16 h-3 w-3 rounded-full"
          style={{
            borderRadius: "50%",
            background: currentMicroGradient,
            boxShadow: isDark
              ? `inset 0 1px 1.5px #ffffff, 0 2px 4px rgba(0,0,0,0.50), 0 0 4px ${style.dropletDarkRim}`
              : `inset 0 1px 1.5px #ffffff, 0 2px 4px rgba(15,23,42,0.12)`,
          }}
        />
      </div>

      {/* Signature Top Hairline Accent */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
        style={{
          background: currentHairline,
        }}
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Metric Title, Icon & Status Flag */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                iconType === "heart" && value !== "--" ? "animate-cardiac-pulse" : ""
              }`}
              style={{
                background: iconBoxBg,
                borderColor: iconBoxBorder,
                boxShadow: iconBoxShadow,
                color: iconColor,
              }}
            >
              {icon}
            </div>

            <span className="truncate text-sm font-black tracking-wider text-slate-900 dark:text-white uppercase font-mono">
              {label}
            </span>
          </div>

          {/* Tactical Status Flag Pill */}
          <span
            className="shrink-0 flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider font-mono border shadow-xs"
            style={{
              background: statusStyle.bg,
              borderColor: statusStyle.border,
              color: statusStyle.text,
            }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full animate-pulse"
              style={{ background: statusStyle.dot }}
            />
            <span>{displayStatus}</span>
          </span>
        </div>

        {/* Current Big Metric Value */}
        <div className="mb-3 flex min-h-[38px] items-baseline gap-1.5">
          <span
            key={value}
            className="animate-telemetry-flash text-3xl font-black leading-none tracking-tight tabular-nums text-slate-950 dark:text-white"
          >
            {value}
          </span>

          {unit && (
            <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-300">
              {unit}
            </span>
          )}
        </div>

        {/* Recessed Tactical Display Screen (86px height across all 5 cards) */}
        <div className="mb-3 flex h-[86px] w-full flex-col justify-center overflow-hidden rounded-[var(--radius-card-inner)] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 shadow-inner">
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

        {/* Normal Range Reference Indicator */}
        {normalRange && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1 shadow-xs">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: "#10b981" }}
            />

            <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
              {normalRange}
            </span>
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
          <div className="mt-2.5 flex items-center gap-1.5 border-t border-black/15 dark:border-white/10 pt-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 font-mono">
            <IoTimeOutline className="text-xs" />
            <span>Last seen {updatedText}</span>
          </div>
        )}
      </div>
    </article>
  );
}
