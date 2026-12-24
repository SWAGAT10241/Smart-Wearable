import { GiRunningShoe } from "react-icons/gi";
import { LuAlarmClock } from "react-icons/lu";
import { FaMountainSun } from "react-icons/fa6";
import { ImFire } from "react-icons/im";

/* =======================================================
 * Mini Graph
 * ======================================================= */

function MiniGraph({ points = [], color }) {
  if (!Array.isArray(points) || points.length < 2) {
    return null;
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const width = 150;
  const height = 28;
  const padding = 2;

  const path = points
    .map((value, index) => {
      const x = padding + (index / (points.length - 1)) * (width - padding * 2);
      const y = height - padding - ((value - min) / range) * (height - padding * 2);
      return `${index ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-2.5 h-6 w-full"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </svg>
  );
}

/* =======================================================
 * Activity Styles
 * ======================================================= */

const ACTIVITY_STYLES = {
  distance: { color: "var(--status-optimal)" },
  duration: { color: "var(--status-info)" },
  elevation: { color: "var(--status-info)" },
  calories: { color: "var(--status-warning)" },
};

/* =======================================================
 * Summary Item
 * ======================================================= */

function SummaryItem({ label, value, unit, sub, icon, color, graphPoints }) {
  return (
    <div className="flex min-w-0 items-start gap-3.5 px-5 py-4">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
        style={{
          background: `color-mix(in srgb, ${color} 10%, transparent)`,
          borderColor: `color-mix(in srgb, ${color} 26%, transparent)`,
          color,
        }}
      >
        <span className="text-[19px]" aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          {label}
        </div>

        <div className="mt-1 flex items-baseline gap-1">
          <span className="truncate text-xl font-bold leading-none tracking-[-0.025em] tabular-nums text-[var(--text-primary)] sm:text-[22px]">
            {value ?? "--"}
          </span>

          {unit && value != null && (
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">
              {unit}
            </span>
          )}
        </div>

        <div className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
          {sub}
        </div>

        <MiniGraph points={graphPoints} color={color} />
      </div>
    </div>
  );
}

/* =======================================================
 * Activity Summary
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
      sub: distance != null ? "Trail distance" : "No activity data",
      icon: <GiRunningShoe />,
      ...ACTIVITY_STYLES.distance,
      graphPoints: distancePoints,
    },
    {
      key: "duration",
      label: "DURATION",
      value: duration,
      unit: "",
      sub: duration != null ? "Active trail time" : "No activity data",
      icon: <LuAlarmClock />,
      ...ACTIVITY_STYLES.duration,
      graphPoints: durationPoints,
    },
    {
      key: "elevation",
      label: "ELEVATION GAIN",
      value:
        elevationGain != null
          ? Math.round(elevationGain).toLocaleString()
          : null,
      unit: "m",
      sub: elevationGain != null ? "Total ascent" : "No elevation data",
      icon: <FaMountainSun />,
      ...ACTIVITY_STYLES.elevation,
      graphPoints: elevationPoints,
    },
    {
      key: "calories",
      label: "CALORIES",
      value: calories != null ? Math.round(calories).toLocaleString() : null,
      unit: "kcal",
      sub: calories != null ? "Estimated burn" : "No calorie data",
      icon: <ImFire />,
      ...ACTIVITY_STYLES.calories,
      graphPoints: caloriePoints,
    },
  ];

  return (
    <section className="overflow-hidden rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-[var(--shadow-card)]">
      <div className="border-b border-[var(--border-default)] px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Activity Summary
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Today&apos;s trail activity
            </p>
          </div>

          <span className="rounded-full border border-[var(--border-accent)] bg-[var(--surface-accent)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-accent)]">
            Today
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px bg-[var(--border-default)] md:grid-cols-2 xl:grid-cols-4">
        {items.map(({ key, ...itemProps }) => (
          <div key={key} className="bg-[var(--surface-card)]">
            <SummaryItem {...itemProps} />
          </div>
        ))}
      </div>
    </section>
  );
}
