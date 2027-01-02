import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  TbArrowLeft,
  TbArrowRight,
  TbClock,
  TbX,
} from "react-icons/tb";
import useUpdatedTime from "../../hooks/useUpdatedTime";
import { useDialogFocusRestore } from "../../hooks/useDialogFocusRestore";
import { useTheme } from "../../context/ThemeContext";
import MiniStats from "../common/MiniStats";
import { LineTrace, BarTrace, GaugeBar, TemperatureGauge } from "../charts";

/**
 * Focused medium-priority modal for inspecting an individual vital or environment sensor,
 * displaying its live trace chart, normal range, Min/Avg/Peak summary, and Prev/Next cycling.
 */
export default function SensorDetailModal({
  sensors = [],
  activeIndex = null,
  onSelectIndex,
  onClose,
}) {
  const isOpen =
    activeIndex != null &&
    activeIndex >= 0 &&
    activeIndex < sensors.length;
  useDialogFocusRestore(isOpen);
  const sensor = isOpen ? sensors[activeIndex] : null;

  const themeContext = useTheme({ optional: true });
  const isDark = themeContext
    ? themeContext.isDark
    : typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");

  const updatedText = useUpdatedTime(sensor?.updatedAt);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && sensors.length > 1) {
        e.preventDefault();
        onSelectIndex((activeIndex - 1 + sensors.length) % sensors.length);
      } else if (e.key === "ArrowRight" && sensors.length > 1) {
        e.preventDefault();
        onSelectIndex((activeIndex + 1) % sensors.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeIndex, sensors.length, onSelectIndex, onClose]);

  if (!isOpen || !sensor) return null;

  const traceColor = isDark
    ? sensor.darkColor || sensor.color || "oklch(0.75 0.16 175)"
    : sensor.color || "oklch(0.58 0.17 155)";

  const goPrev = () => {
    if (sensors.length <= 1) return;
    onSelectIndex((activeIndex - 1 + sensors.length) % sensors.length);
  };

  const goNext = () => {
    if (sensors.length <= 1) return;
    onSelectIndex((activeIndex + 1) % sensors.length);
  };

  const displayStatus =
    sensor.status || (sensor.value !== "--" ? "Nominal" : "Standby");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${sensor.label} Telemetry Details`}
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 animate-fade-in"
    >
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close sensor details"
        className="fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm cursor-default"
        onClick={onClose}
      />

      {/* Modal Panel */}
      <div
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text)] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)]">
              {sensor.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-text)]">
                  {sensor.label}
                </h2>
                <span className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  {displayStatus}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)] font-mono">
                Sensor {activeIndex + 1} of {sensors.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sensor detail modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <TbX className="h-4 w-4" strokeWidth={1.85} />
          </button>
        </div>

        {/* Live Metric & Chart */}
        <div className="p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black tracking-tight tabular-nums text-[var(--color-text)]">
                {sensor.value}
              </span>
              {sensor.unit && (
                <span className="font-mono text-sm font-semibold text-[var(--color-text-secondary)]">
                  {sensor.unit}
                </span>
              )}
            </div>

            {updatedText && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-text-muted)]">
                <TbClock className="h-3.5 w-3.5" strokeWidth={1.85} />
                Last seen {updatedText}
              </span>
            )}
          </div>

          {/* Focused Chart Surface */}
          <div className="flex h-[128px] w-full flex-col justify-center overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/40 p-3">
            {sensor.variant === "ppg" && (
              <LineTrace
                color={traceColor}
                samples={sensor.signal}
                sensorType="heart"
                emptyText="Waiting for pulse data..."
              />
            )}
            {sensor.variant === "line" && (
              <LineTrace color={traceColor} samples={sensor.signal} />
            )}
            {sensor.variant === "bars" && (
              <BarTrace
                color={traceColor}
                samples={sensor.signal}
                emptyText="Waiting for humidity data..."
              />
            )}
            {sensor.variant === "gauge" && (
              <GaugeBar pct={sensor.gaugePct} color={traceColor} />
            )}
            {sensor.variant === "tempGauge" && (
              <TemperatureGauge temperature={sensor.value} />
            )}
            {sensor.variant === "pressure" && (
              <LineTrace
                color={traceColor}
                samples={sensor.signal}
                sensorType="pressure"
                emptyText="Waiting for pressure data..."
              />
            )}
          </div>

          {sensor.normalRange && (
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--color-text-secondary)]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--status-optimal)]" />
              <span>{sensor.normalRange}</span>
            </div>
          )}

          <MiniStats items={sensor.miniStats} />
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] bg-[var(--surface-elevated)]/30 px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <TbArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <span>Next</span>
              <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          </div>

          <Link
            to="/history"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)]"
          >
            <span>Incident History</span>
            <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
          </Link>
        </div>
      </div>
    </div>
  );
}
