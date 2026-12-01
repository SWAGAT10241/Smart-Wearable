import {
  IoSpeedometerOutline,
  IoPulseOutline,
  IoTimeOutline,
  IoWarningOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";

/**
 * KinematicRiskBreakdown — Renders the on-device / backend AI Edge Risk Engine factors.
 * Strictly uses OKLCH color models & design system tokens.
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
    if (val >= 80)
      return {
        label: "CRITICAL IMPACT",
        color: "oklch(0.65 0.22 25)",
        bg: "oklch(0.65 0.22 25 / 0.15)",
        border: "oklch(0.65 0.22 25 / 0.35)",
      };
    if (val >= 50)
      return {
        label: "MODERATE RISK",
        color: "oklch(0.75 0.18 70)",
        bg: "oklch(0.75 0.18 70 / 0.15)",
        border: "oklch(0.75 0.18 70 / 0.35)",
      };
    return {
      label: "NOMINAL",
      color: "oklch(0.85 0.18 155)",
      bg: "oklch(0.85 0.18 155 / 0.15)",
      border: "oklch(0.85 0.18 155 / 0.35)",
    };
  };

  const badge = getRiskBadge(score);

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[var(--brand-navy-card-bg)] p-3.5 shadow-[inset_0_1px_0_0_oklch(1_0_0/0.08),0_6px_20px_oklch(0_0_0/0.3)] backdrop-blur-md">
      {/* Top Header & Composite Risk Score */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-2">
          <IoSpeedometerOutline className="h-4 w-4 text-[var(--brand-teal)]" />
          <h3 className="font-mono text-xs font-bold tracking-wider uppercase text-white">
            Edge AI Kinematic Risk Assessment
          </h3>
        </div>

        <span
          className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest border"
          style={{
            color: badge.color,
            background: badge.bg,
            borderColor: badge.border,
          }}
        >
          {badge.label} · {score}/100
        </span>
      </div>

      {/* Progress Metric Bar */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
          <span>Calculated Risk Probability</span>
          <span className="font-bold text-white">{score}%</span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/40 border border-white/10">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${Math.min(100, score)}%`,
              background: `linear-gradient(90deg, oklch(0.85 0.18 155), oklch(0.75 0.18 70) 50%, oklch(0.65 0.22 25))`,
            }}
          />
        </div>
      </div>

      {/* 3 Kinematic Factor Cards Grid */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {/* Peak Impact Force */}
        <div className="rounded-md border border-white/[0.08] bg-black/25 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-slate-400">
            <IoWarningOutline className="h-3 w-3 text-amber-400" />
            <span>Peak Impact</span>
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-white">
            {peakG} <span className="text-[10px] font-normal text-slate-400">G</span>
          </div>
          <div className="mt-0.5 text-[9px] font-mono text-slate-500">
            {peakG > 3.0 ? "High Vector" : "Moderate"}
          </div>
        </div>

        {/* Post-Impact Immobility */}
        <div className="rounded-md border border-white/[0.08] bg-black/25 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-slate-400">
            <IoTimeOutline className="h-3 w-3 text-rose-400" />
            <span>Immobility</span>
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-white">
            {immobilitySec} <span className="text-[10px] font-normal text-slate-400">sec</span>
          </div>
          <div className="mt-0.5 text-[9px] font-mono text-slate-500">
            {immobilitySec > 30 ? "No Motion Detected" : "Transient"}
          </div>
        </div>

        {/* Heart Rate Shock Delta */}
        <div className="rounded-md border border-white/[0.08] bg-black/25 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-slate-400">
            <IoPulseOutline className="h-3 w-3 text-[var(--brand-teal)]" />
            <span>HR Delta</span>
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-white">
            {hrDelta} <span className="text-[10px] font-normal text-slate-400">bpm</span>
          </div>
          <div className="mt-0.5 text-[9px] font-mono text-slate-500">
            Physiological Spike
          </div>
        </div>
      </div>

      {/* AI Recommendation Banner */}
      <div className="mt-3 flex items-start gap-2 rounded-md border border-teal-500/25 bg-teal-500/10 p-2 text-[11px] text-teal-200">
        <IoShieldCheckmarkOutline className="h-4 w-4 shrink-0 text-teal-400 mt-0.5" />
        <div className="leading-snug">
          <span className="font-semibold text-white">Action Protocol ({confidence}% Confidence): </span>
          {score >= 80
            ? "Immediate Search & Rescue helicopter escalation recommended. Coordinate ground paramedics to WGS84 fix."
            : "Monitor for secondary disorientation. Keep audio telemetry link open."}
        </div>
      </div>
    </div>
  );
}
