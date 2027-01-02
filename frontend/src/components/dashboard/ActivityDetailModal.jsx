import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { TbArrowRight, TbGauge, TbMountain, TbWalk, TbX } from "react-icons/tb";
import ActivitySummary from "../ActivitySummary";
import { useDialogFocusRestore } from "../../hooks/useDialogFocusRestore";

function formatPace(distanceKm, durationMs) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0.05 || !durationMs || durationMs <= 0) {
    return "--";
  }
  const minutesPerKm = durationMs / 60000 / distanceKm;
  if (!Number.isFinite(minutesPerKm) || minutesPerKm > 99) return "--";
  const mins = Math.floor(minutesPerKm);
  const secs = Math.round((minutesPerKm - mins) * 60);
  return `${mins}:${String(secs === 60 ? 0 : secs).padStart(2, "0")}`;
}

function formatSpeed(distanceKm, durationMs) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || !durationMs || durationMs <= 0) {
    return "--";
  }
  const kmh = distanceKm / (durationMs / 3600000);
  return Number.isFinite(kmh) ? kmh.toFixed(1) : "--";
}

/**
 * Click-to-open Trail Activity & Pace modal triggered from the Dashboard bottom strip.
 * Keeps movement metrics accessible without duplicating Incident History or creating tab confusion.
 */
export default function ActivityDetailModal({
  isOpen,
  onClose,
  activity = {},
  calories = null,
  trail = [],
}) {
  useDialogFocusRestore(isOpen);
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const trailBounds = useMemo(() => {
    const altitudes = (Array.isArray(trail) ? trail : [])
      .map((p) => Number(p.altitude))
      .filter(Number.isFinite);

    return {
      waypoints: Array.isArray(trail) ? trail.length : 0,
      minAlt: altitudes.length > 0 ? Math.min(...altitudes) : null,
      maxAlt: altitudes.length > 0 ? Math.max(...altitudes) : null,
    };
  }, [trail]);

  if (!isOpen) return null;

  const avgSpeed = formatSpeed(activity.distance, activity.durationMs);
  const avgPace = formatPace(activity.distance, activity.durationMs);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Today's Trail Activity Details"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 animate-fade-in"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close activity details"
        onClick={onClose}
        className="fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm cursor-default"
      />
      <div
        className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-teal-600 dark:text-teal-400">
              <TbWalk className="h-5 w-5" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-sans text-base font-bold tracking-tight text-[var(--color-text)]">
                Today&apos;s Trail Activity
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] font-mono truncate">
                Distance, pace, elevation gain, and estimated energy burn
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
          >
            <TbX className="h-4 w-4" strokeWidth={1.85} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <ActivitySummary
            distance={activity.distance}
            duration={activity.duration}
            elevationGain={activity.elevationGain}
            calories={calories}
            distancePoints={activity.distancePoints}
            durationPoints={activity.durationPoints}
            elevationPoints={activity.elevationPoints}
            caloriePoints={activity.caloriePoints}
          />

          {/* Compact Pace & Elevation Bounds Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/30 p-3.5">
              <div className="flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                <span>Pace & Speed</span>
                <TbGauge className="h-4 w-4 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
              </div>
              <div className="mt-2 flex items-baseline gap-3 font-mono">
                <span className="text-xl font-black tabular-nums text-[var(--color-text)]">
                  {avgSpeed} <span className="text-xs font-medium text-[var(--color-text-secondary)]">km/h</span>
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">·</span>
                <span className="text-sm font-bold tabular-nums text-[var(--color-text)]">
                  {avgPace} <span className="text-xs font-medium text-[var(--color-text-secondary)]">/km</span>
                </span>
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/30 p-3.5">
              <div className="flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                <span>Elevation & Waypoints</span>
                <TbMountain className="h-4 w-4 text-emerald-500" strokeWidth={1.85} />
              </div>
              <div className="mt-2 flex items-baseline gap-3 font-mono">
                <span className="text-xl font-black tabular-nums text-[var(--color-text)]">
                  {trailBounds.minAlt != null && trailBounds.maxAlt != null
                    ? `${Math.round(trailBounds.minAlt)}–${Math.round(trailBounds.maxAlt)} m`
                    : "--"}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">·</span>
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {trailBounds.waypoints} waypoints
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] bg-[var(--surface-elevated)]/30 px-5 py-3">
          <span className="text-xs text-[var(--color-text-muted)] font-mono">
            Full route & sensor replays are in Incident History
          </span>

          <Link
            to="/history"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)]"
          >
            <span>Open History</span>
            <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
          </Link>
        </div>
      </div>
    </div>
  );
}
