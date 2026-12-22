import {
  TbActivityHeartbeat,
  TbAlertTriangle,
  TbClock,
  TbGauge,
  TbShieldCheck,
} from "react-icons/tb";

/**
 * KinematicRiskBreakdown — Renders recorded impact & physiological factors
 * using adaptive matte tokens and hairline dividers.
 */
export default function KinematicRiskBreakdown({ riskData, isSevere = false }) {
  const score = riskData?.riskScore ?? (isSevere ? 92 : 68);
  const confidence = riskData?.confidenceScore
    ? Math.round(riskData.confidenceScore * 100)
    : 95;
  const peakG = riskData?.sensorSnapshot?.peakG ?? (isSevere ? 4.2 : 2.6);
  const immobilitySec =
    riskData?.sensorSnapshot?.immobilitySeconds ?? (isSevere ? 45 : 18);
  const hrDelta = riskData?.sensorSnapshot?.hrDelta ?? (isSevere ? "+38" : "+14");

  const getRiskBadge = (val) => {
    if (val >= 80) {
      return {
        label: "CRITICAL IMPACT",
        color: "oklch(0.62 0.22 25)",
        bg: "oklch(0.62 0.22 25 / 0.14)",
        border: "oklch(0.62 0.22 25 / 0.35)",
      };
    }
    if (val >= 50) {
      return {
        label: "MODERATE RISK",
        color: "oklch(0.68 0.18 65)",
        bg: "oklch(0.68 0.18 65 / 0.14)",
        border: "oklch(0.68 0.18 65 / 0.35)",
      };
    }
    return {
      label: "NOMINAL",
      color: "oklch(0.58 0.17 155)",
      bg: "oklch(0.58 0.17 155 / 0.14)",
      border: "oklch(0.58 0.17 155 / 0.35)",
    };
  };

  const badge = getRiskBadge(score);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 space-y-3.5">
      {/* Header & Composite Risk Score */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
        <div className="flex items-center gap-2">
          <TbGauge
            className="h-4 w-4 text-teal-600 dark:text-teal-400"
            strokeWidth={1.85}
          />
          <h3 className="font-mono text-xs font-bold tracking-wider uppercase text-[var(--color-text)]">
            Kinematic Risk Breakdown
          </h3>
        </div>

        <span
          className="rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-xs font-bold tracking-wider border"
          style={{
            color: badge.color,
            background: badge.bg,
            borderColor: badge.border,
          }}
        >
          {badge.label} · {score}/100
        </span>
      </div>

      {/* Risk Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-xs font-mono text-[var(--color-text-secondary)]">
          <span>Calculated Risk Score</span>
          <span className="font-bold text-[var(--color-text)] tabular-nums">
            {score}%
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)] border border-[var(--border-default)]">
          <div
            className="h-full rounded-full transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-500 ease-out"
            style={{
              width: `${Math.min(100, score)}%`,
              background:
                "linear-gradient(90deg, oklch(0.65 0.18 155), oklch(0.72 0.18 65) 50%, oklch(0.62 0.22 25))",
            }}
          />
        </div>
      </div>

      {/* 3-Column Hairline Factor Strip */}
      <div className="grid grid-cols-3 border-t border-[var(--border-default)] pt-3 divide-x divide-[var(--border-default)]">
        <div className="px-2 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-mono text-[var(--color-text-secondary)]">
            <TbAlertTriangle
              className="h-3.5 w-3.5 text-amber-500"
              strokeWidth={1.85}
            />
            <span>Peak Impact</span>
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text)] tabular-nums">
            {peakG} <span className="text-xs font-normal text-[var(--color-text-muted)]">G</span>
          </div>
          <div className="mt-0.5 text-xs font-mono text-[var(--color-text-muted)]">
            {peakG > 3.0 ? "High Vector" : "Moderate"}
          </div>
        </div>

        <div className="px-2 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-mono text-[var(--color-text-secondary)]">
            <TbClock
              className="h-3.5 w-3.5 text-rose-500"
              strokeWidth={1.85}
            />
            <span>Immobility</span>
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text)] tabular-nums">
            {immobilitySec}{" "}
            <span className="text-xs font-normal text-[var(--color-text-muted)]">
              sec
            </span>
          </div>
          <div className="mt-0.5 text-xs font-mono text-[var(--color-text-muted)]">
            {immobilitySec > 30 ? "Prolonged stillness" : "Transient"}
          </div>
        </div>

        <div className="px-2 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-mono text-[var(--color-text-secondary)]">
            <TbActivityHeartbeat
              className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
              strokeWidth={1.85}
            />
            <span>HR Delta</span>
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--color-text)] tabular-nums">
            {hrDelta}{" "}
            <span className="text-xs font-normal text-[var(--color-text-muted)]">
              bpm
            </span>
          </div>
          <div className="mt-0.5 text-xs font-mono text-[var(--color-text-muted)]">
            Heart rate shift
          </div>
        </div>
      </div>

      {/* Recommended Action Note */}
      <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/50 p-2.5 text-xs text-[var(--color-text-secondary)]">
        <TbShieldCheck
          className="h-4 w-4 shrink-0 text-[var(--status-optimal)] mt-0.5"
          strokeWidth={1.85}
        />
        <div className="leading-snug">
          <span className="font-semibold text-[var(--color-text)]">
            Guidance ({confidence}% confidence):{" "}
          </span>
          {score >= 80
            ? "Immediate rescue dispatch recommended using the WGS84 coordinates above."
            : "Verify wearer status and keep telemetry monitoring active."}
        </div>
      </div>
    </div>
  );
}
