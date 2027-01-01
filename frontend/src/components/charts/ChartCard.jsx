import Sparkline from "./Sparkline";

export default function ChartCard({
  title,
  points,
  color,
  unit,
  sensorType = "generic",
  normalRange,
  className = "",
}) {
  const values = Array.isArray(points)
    ? points.map(Number).filter(Number.isFinite)
    : [];

  const latest = values.length > 0 ? values[values.length - 1] : null;
  const minimum = values.length > 0 ? Math.min(...values) : null;
  const maximum = values.length > 0 ? Math.max(...values) : null;

  const average =
    values.length > 0
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : null;

  const formatValue = (value) => {
    if (!Number.isFinite(value)) {
      return "--";
    }
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  };

  const unitSuffix = unit ? ` ${unit}` : "";
  const summaryText =
    values.length > 0
      ? `${title}: latest ${formatValue(latest)}${unitSuffix}, ranging ${formatValue(minimum)} to ${formatValue(maximum)}${unitSuffix} (avg ${formatValue(average)}${unitSuffix}) across ${values.length} readings.`
      : `${title}: no readings recorded yet.`;

  return (
    <figure
      aria-label={summaryText}
      className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-sm transition hover:border-[var(--color-accent)]/30 hover:shadow-md ${className}`}
    >
      {/* Header */}
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-[var(--color-text)]">
              {title}
            </h3>
            {normalRange && (
              <span className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 px-2 py-0.5 font-mono text-xs sm:text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {normalRange}
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
            {values.length > 0 ? `${values.length} readings` : "No readings"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-[var(--color-text)] leading-tight">
            {latest != null ? formatValue(latest) : "--"}
          </div>
          {unit && (
            <div className="mt-0.5 font-mono text-xs font-medium text-[var(--color-text-muted)]">
              {unit}
            </div>
          )}
        </div>
      </div>

      {/* Chart with scale */}
      <div className="rounded-md bg-[var(--color-surface-alt)] p-3">
        <Sparkline
          points={values}
          color={color}
          unit={unit}
          sensorType={sensorType}
        />
      </div>

      {/* Statistics */}
      <div className="mt-3.5 grid grid-cols-3 border-t border-[var(--color-border)] pt-3 text-center">
        <div className="pr-2">
          <div className="text-xs sm:text-sm font-bold tabular-nums text-[var(--color-text)]">
            {minimum != null ? formatValue(minimum) : "--"}
          </div>
          <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            MIN
          </div>
        </div>
        <div className="border-l border-[var(--color-border)] px-2">
          <div className="text-xs sm:text-sm font-bold tabular-nums text-[var(--color-text)]">
            {average != null ? formatValue(average) : "--"}
          </div>
          <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            AVG
          </div>
        </div>
        <div className="border-l border-[var(--color-border)] pl-2">
          <div className="text-xs sm:text-sm font-bold tabular-nums text-[var(--color-text)]">
            {maximum != null ? formatValue(maximum) : "--"}
          </div>
          <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            MAX
          </div>
        </div>
      </div>
      <figcaption className="mt-2.5 border-t border-[var(--color-border)]/60 pt-2 text-xs leading-snug text-[var(--color-text-muted)]">
        {summaryText}
      </figcaption>
    </figure>
  );
}
