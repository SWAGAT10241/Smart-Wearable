import { useEffect, useMemo, useRef, useState } from "react";
import { HISTORY_RANGES } from "../hooks/useTelemetryHistory";
import {
  REPORT_SECTIONS,
  buildReport,
  exportReportCsv,
  exportReportPrintable,
} from "../lib/reportExport";
import {
  IoCloseOutline,
  IoDocumentTextOutline,
  IoDownloadOutline,
  IoPrintOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";

function formatWindow(date) {
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function countLabel(count, singular) {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

export default function ExportReportDialog({
  open,
  onClose,
  range,
  onRangeChange,
  loading = false,
  deviceName,
  deviceId,
  vitals = [],
  environment = [],
  trail = [],
  falls = [],
}) {
  const [format, setFormat] = useState("csv"); // "csv" | "print"
  const [sections, setSections] = useState({
    vitals: true,
    environment: true,
    trail: true,
    falls: true,
  });
  const [error, setError] = useState(null);

  const dialogRef = useRef(null);
  const previouslyFocused = useRef(null);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  // Snapshot the window end when the dialog opens or the range changes.
  const [windowEnd, setWindowEnd] = useState(() => new Date());

  useEffect(() => {
    if (!open) return undefined;

    setError(null);
    setWindowEnd(new Date());

    previouslyFocused.current = document.activeElement;
    dialogRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused.current instanceof HTMLElement) {
        previouslyFocused.current.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (open) setWindowEnd(new Date());
  }, [range, open]);

  const windowStart = useMemo(
    () => new Date(windowEnd.getTime() - range * 60 * 60 * 1000),
    [windowEnd, range],
  );

  const activeSectionIds = useMemo(
    () => REPORT_SECTIONS.filter((section) => sections[section.id]).map((section) => section.id),
    [sections],
  );

  const preview = useMemo(
    () =>
      buildReport({
        deviceName,
        deviceId,
        rangeHours: range,
        now: windowEnd,
        vitals,
        environment,
        trail,
        falls,
        sections,
      }),
    [deviceName, deviceId, range, windowEnd, vitals, environment, trail, falls, sections],
  );

  if (!open) return null;

  const toggleSection = (id) => {
    setSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExport = () => {
    setError(null);

    if (activeSectionIds.length === 0) {
      setError("Select at least one section to include in the report.");
      return;
    }

    try {
      const report = buildReport({
        deviceName,
        deviceId,
        rangeHours: range,
        now: new Date(),
        vitals,
        environment,
        trail,
        falls,
        sections,
      });

      if (format === "csv") {
        exportReportCsv(report);
      } else {
        exportReportPrintable(report);
      }
      onClose();
    } catch (err) {
      setError(err.message || "Failed to export report");
    }
  };

  const canExport = !loading && activeSectionIds.length > 0;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-report-title"
        tabIndex={-1}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-[0_24px_70px_rgba(2,6,23,0.45)] outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] p-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-[#2DD4BF]">
              <IoDocumentTextOutline className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="export-report-title"
                className="text-base font-bold tracking-tight text-[var(--text-primary)]"
              >
                Export History Report
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Vitals, location trail and fall events for the selected window.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <IoCloseOutline className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          {/* Time range */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Time range
            </legend>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] p-0.5">
                {HISTORY_RANGES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={range === item.hours}
                    onClick={() => onRangeChange(item.hours)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                      range === item.hours
                        ? "border border-teal-500/30 bg-[#0E9C8C]/25 text-[#42E3D0] shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {formatWindow(windowStart)} → {formatWindow(windowEnd)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Matches the History window. Changing it reloads data for the new range.
            </p>
          </fieldset>

          {/* Sections */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Include in report
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {REPORT_SECTIONS.map((section) => {
                const checked = Boolean(sections[section.id]);
                return (
                  <label
                    key={section.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                      checked
                        ? "border-teal-500/35 bg-[#0E9C8C]/10"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSection(section.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#0E9C8C]"
                    />
                    <span className="flex flex-col">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {section.label}
                      </span>
                      <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                        {section.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Format */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Format
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                  format === "csv"
                    ? "border-teal-500/40 bg-[#0E9C8C]/10"
                    : "border-[var(--border-default)] bg-[var(--surface-elevated)]"
                }`}
              >
                <input
                  type="radio"
                  name="export-format"
                  value="csv"
                  checked={format === "csv"}
                  onChange={() => setFormat("csv")}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#0E9C8C]"
                />
                <span className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <IoDownloadOutline className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    CSV spreadsheet
                  </span>
                  <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                    One .csv file with a summary and a table per section.
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                  format === "print"
                    ? "border-teal-500/40 bg-[#0E9C8C]/10"
                    : "border-[var(--border-default)] bg-[var(--surface-elevated)]"
                }`}
              >
                <input
                  type="radio"
                  name="export-format"
                  value="print"
                  checked={format === "print"}
                  onChange={() => setFormat("print")}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#0E9C8C]"
                />
                <span className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <IoPrintOutline className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    Printable summary
                  </span>
                  <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                    Opens the print dialog with a formatted report — print or save as PDF.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {/* Data preview */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-3">
            {loading ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Loading telemetry for the {range}h window…
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
                {sections.vitals && (
                  <span>
                    Vitals:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {preview.summary.vitals.count}
                    </strong>
                  </span>
                )}
                {sections.environment && (
                  <span>
                    Environment:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {preview.summary.environment.count}
                    </strong>
                  </span>
                )}
                {sections.trail && (
                  <span>
                    Trail:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {countLabel(preview.summary.trail.count, "waypoint")}
                    </strong>
                  </span>
                )}
                {sections.falls && (
                  <span>
                    Falls:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {countLabel(preview.summary.falls.count, "event")}
                    </strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400"
            >
              {error}
            </p>
          )}

          {/* Sensitive data note */}
          <p className="flex items-start gap-1.5 text-[11px] leading-snug text-[var(--text-muted)]">
            <IoShieldCheckmarkOutline className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
            Reports contain sensitive health and location data. Device IDs are masked.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-default)] p-5 pt-4 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={!canExport}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-teal-500/40 bg-[#0E9C8C]/25 px-4 py-2 text-xs font-bold text-[#42E3D0] shadow-sm transition hover:bg-[#0E9C8C]/35 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {format === "csv" ? (
              <IoDownloadOutline className="h-4 w-4" />
            ) : (
              <IoPrintOutline className="h-4 w-4" />
            )}
            <span>{format === "csv" ? "Download CSV" : "Open printable summary"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
