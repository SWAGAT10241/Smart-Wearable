import { useId } from "react";
import {
  TbClock,
  TbFlame,
  TbTrendingUp,
  TbWalk,
} from "react-icons/tb";
import { formatDuration } from "../utils/formatters";

/* =======================================================
 * Mini Sparkline with Area Fill & Live Trend Pulse
 * ======================================================= */

function MiniGraph({ points = [], strokeColor, gradientId }) {
  if (!Array.isArray(points) || points.length < 2) {
    return (
      <div className="mt-2 h-9 w-full flex items-center">
        <div className="h-0.5 w-full bg-slate-200/40 dark:bg-slate-800/40 rounded-full" />
      </div>
    );
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const width = 160;
  const height = 36;
  const padding = 3;

  const coords = points.map((value, index) => {
    const x = padding + (index / (points.length - 1)) * (width - padding * 2);
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    return { x, y };
  });

  const linePath = coords
    .map((c, i) => `${i ? "L" : "M"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const lastCoord = coords[coords.length - 1];

  // Closed area polygon for smooth gradient fill under trace
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-2 h-9 w-full overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* Filled Area Under Sparkline */}
      <path d={areaPath} fill={`url(#${gradientId})`} />

      {/* Crisp Main Line Trace */}
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Quiet Endpoint Indicator */}
      <circle
        cx={lastCoord.x}
        cy={lastCoord.y}
        r="2.75"
        fill={strokeColor}
      />
    </svg>
  );
}

/* =======================================================
 * Activity Color Tokens (Pure OKLCH & Hex)
 * ======================================================= */

const METRIC_PALETTES = {
  distance: {
    stroke: "oklch(0.72 0.16 175)",
    boxBg: "oklch(0.75 0.16 175 / 0.12)",
    boxBorder: "oklch(0.75 0.16 175 / 0.35)",
    boxColor: "oklch(0.85 0.16 175)",
  },
  duration: {
    stroke: "oklch(0.72 0.15 230)",
    boxBg: "oklch(0.75 0.15 230 / 0.12)",
    boxBorder: "oklch(0.75 0.15 230 / 0.35)",
    boxColor: "oklch(0.85 0.15 230)",
  },
  elevation: {
    stroke: "oklch(0.72 0.18 155)",
    boxBg: "oklch(0.80 0.18 155 / 0.12)",
    boxBorder: "oklch(0.80 0.18 155 / 0.35)",
    boxColor: "oklch(0.88 0.18 155)",
  },
  calories: {
    stroke: "oklch(0.75 0.18 65)",
    boxBg: "oklch(0.78 0.18 65 / 0.12)",
    boxBorder: "oklch(0.78 0.18 65 / 0.35)",
    boxColor: "oklch(0.88 0.18 65)",
  },
};

/* =======================================================
 * Summary Item
 * ======================================================= */

function buildTrendSummary(label, value, unit, graphPoints, formatPoint) {
  const unitSuffix = value != null && unit ? ` ${unit}` : "";
  if (Array.isArray(graphPoints) && graphPoints.length >= 2) {
    const min = Math.min(...graphPoints);
    const max = Math.max(...graphPoints);
    const formatValue = typeof formatPoint === "function" ? formatPoint : (v) => String(v);
    return `${label}: ${value ?? "--"}${unitSuffix}, trend range ${formatValue(min)} to ${formatValue(max)} across ${graphPoints.length} samples.`;
  }
  return `${label}: ${value ?? "no data"}${unitSuffix}, no trend samples recorded.`;
}

function SummaryItem({
  label,
  value,
  unit,
  sub,
  icon,
  palette,
  graphPoints,
  formatPoint,
}) {
  const gradientId = useId();
  const trendSummary = buildTrendSummary(label, value, unit, graphPoints, formatPoint);

  return (
    <figure
      aria-label={trendSummary}
      className="group m-0 flex min-w-0 items-center gap-3.5 p-4 sm:p-5 transition-[color,background-color,border-color,opacity,transform,box-shadow] hover:bg-slate-500/5 cursor-default"
    >
      <figcaption className="sr-only">{trendSummary}</figcaption>
      {/* Tactical Icon Box */}
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors duration-200"
        style={{
          background: palette.boxBg,
          borderColor: palette.boxBorder,
          color: palette.boxColor,
        }}
      >
        <span className="text-xl">{icon}</span>
      </div>

      {/* Metric Content & Sparkline */}
      <div className="min-w-0 flex-1">
        <div className="text-xs font-black uppercase tracking-wider text-[var(--color-text-secondary)] font-mono">
          {label}
        </div>

        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="truncate text-xl sm:text-2xl font-black leading-none tracking-tight tabular-nums text-[var(--color-text)] font-mono">
            {value ?? "--"}
          </span>

          {unit && value != null && (
            <span className="text-xs font-bold text-[var(--color-text-secondary)] font-mono">
              {unit}
            </span>
          )}
        </div>

        <div className="mt-0.5 text-xs font-medium text-[var(--color-text-muted)] truncate">
          {sub}
        </div>

        <MiniGraph
          points={graphPoints}
          strokeColor={palette.stroke}
          gradientId={gradientId}
        />
      </div>
    </figure>
  );
}

/* =======================================================
 * Activity Summary Main Container
 * ======================================================= */

export default function ActivitySummary({
  distance = null,
  duration = null,
  elevationGain = null,
  calories = null,
  distancePoints = [],
  durationPoints = [],
  elevationPoints = [],
  caloriePoints = [],
}) {
  const items = [
    {
      key: "distance",
      label: "DISTANCE",
      value: distance != null ? Number(distance).toFixed(1) : null,
      unit: "km",
      sub: distance != null ? "Total trail distance" : "No activity data",
      icon: <TbWalk strokeWidth={1.85} />,
      palette: METRIC_PALETTES.distance,
      graphPoints: distancePoints,
    },
    {
      key: "duration",
      label: "DURATION",
      value: duration,
      unit: "",
      sub: duration != null ? "Active time on trail" : "No activity data",
      icon: <TbClock strokeWidth={1.85} />,
      palette: METRIC_PALETTES.duration,
      graphPoints: durationPoints,
      formatPoint: (ms) => formatDuration(ms) || "00:00:00",
    },
    {
      key: "elevation",
      label: "ELEVATION GAIN",
      value:
        elevationGain != null
          ? Math.round(elevationGain).toLocaleString()
          : null,
      unit: "m",
      sub: elevationGain != null ? "Total vertical ascent" : "No elevation data",
      icon: <TbTrendingUp strokeWidth={1.85} />,
      palette: METRIC_PALETTES.elevation,
      graphPoints: elevationPoints,
    },
    {
      key: "calories",
      label: "CALORIES",
      value: calories != null ? Math.round(calories).toLocaleString() : null,
      unit: "kcal",
      sub: calories != null ? "Estimated energy burn" : "No calorie data",
      icon: <TbFlame strokeWidth={1.85} />,
      palette: METRIC_PALETTES.calories,
      graphPoints: caloriePoints,
    },
  ];

  return (
    <section className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-text)]">
            Activity Summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
            Today's telemetry metrics and physiological energy expenditure
          </p>
        </div>

        <span className="rounded-[var(--radius-sm)] border border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--status-optimal)]">
          TODAY
        </span>
      </div>

      {/* 4-Column Metric Grid with 1px Tactical Dividers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]">
        {items.map(({ key, ...itemProps }) => (
          <div key={key} className="min-w-0">
            <SummaryItem {...itemProps} />
          </div>
        ))}
      </div>
    </section>
  );
}
