import { useState, useEffect } from "react";
import {
  TbAlertTriangle,
  TbArrowBackUp,
  TbCircleCheck,
  TbGauge,
  TbMapPin,
  TbPhone,
  TbUrgent,
  TbX,
} from "react-icons/tb";
import { fallsApi } from "../lib/apiClient";
import { useAuth } from "../context/AuthContext";
import { useLiveData } from "../context/LiveDataContext";
import { useDialogFocusRestore } from "../hooks/useDialogFocusRestore";

// Per design.md §4.6 — full-screen emergency modal, cannot be dismissed by clicking outside,
// auto-escalates to SOS if the wearer doesn't respond in time.
export default function FallAlertModal() {
  const { activeFall, dismissFall, restoreFall } = useLiveData();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [error, setError] = useState("");
  const [undoEntry, setUndoEntry] = useState(null);
  useDialogFocusRestore(Boolean(activeFall));

  const activeFallId = activeFall?._id || activeFall?.id || null;

  useEffect(() => {
    setError("");
    setPendingAction(null);
  }, [activeFallId]);

  useEffect(() => {
    if (!undoEntry) return undefined;
    const timer = setTimeout(() => setUndoEntry(null), 10000);
    return () => clearTimeout(timer);
  }, [undoEntry]);

  useEffect(() => {
    if (!activeFall) return;
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const rootStyle = getComputedStyle(document.documentElement);
    const scrollbarGutter =
      rootStyle.scrollbarGutter || rootStyle.getPropertyValue("scrollbar-gutter") || "";
    const hasStableGutter = scrollbarGutter.includes("stable");
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    // Avoid double horizontal compensation when `html { scrollbar-gutter: stable }` already reserves space
    if (scrollbarWidth > 0 && !hasStableGutter) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [activeFall]);

  async function handleUndoDismiss() {
    if (!undoEntry || undoBusy) return;
    setUndoBusy(true);
    setError("");
    try {
      const { fall, previousStatus } = undoEntry;
      await fallsApi.updateStatus(fall._id, previousStatus);
      setUndoEntry(null);
      if (typeof restoreFall === "function") {
        restoreFall({ ...fall, status: previousStatus });
      }
    } catch (err) {
      setError(err?.message || "Could not undo fall alert dismissal.");
    } finally {
      setUndoBusy(false);
    }
  }

  if (!activeFall) {
    if (!undoEntry) return null;
    const label =
      undoEntry.nextStatus === "confirmed_false_alarm"
        ? "Fall alert marked false alarm."
        : "Fall alert marked resolved.";

    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[950] flex max-w-[calc(100vw-32px)] flex-wrap items-center gap-3 overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 py-3 text-xs font-medium text-[var(--color-text)] shadow-2xl animate-undo-enter motion-reduce:animate-none"
      >
        <div
          aria-hidden="true"
          className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[var(--action-primary)]"
          style={{ "--undo-duration": "10s" }}
        />
        <TbCircleCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" strokeWidth={1.9} />
        <span>{error || label}</span>
        <button
          type="button"
          disabled={undoBusy}
          onClick={handleUndoDismiss}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-60 cursor-pointer"
        >
          <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>{undoBusy ? "Restoring…" : "Undo"}</span>
        </button>
        <button
          type="button"
          aria-label="Dismiss undo notice"
          onClick={() => {
            setError("");
            setUndoEntry(null);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
        >
          <TbX className="h-4 w-4" strokeWidth={1.85} />
        </button>
      </div>
    );
  }

  async function handleStatus(status) {
    const fallSnapshot = activeFall;
    const previousStatus = activeFall.status || "detected";
    setBusy(true);
    setPendingAction(status);
    setError("");
    try {
      await fallsApi.updateStatus(activeFall._id, status);
      setUndoEntry({ fall: fallSnapshot, previousStatus, nextStatus: status });
      dismissFall();
    } catch (err) {
      setError(
        err?.message || "Could not update alert status. Check connection and try again.",
      );
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  const handleUserOkay = () => handleStatus("confirmed_false_alarm");
  const handleAlertReceived = () => handleStatus("resolved");

  const severity = (activeFall.severity || "moderate").toLowerCase();
  const isSevere = severity === "severe";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Critical Fall Detection Alert"
      data-lenis-prevent="true"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm bg-[oklch(0_0_0/0.65)] animate-fade-in"
    >
      <div
        data-lenis-prevent="true"
        className="relative flex w-[540px] max-w-[94vw] flex-col items-center gap-4 rounded-[var(--card-radius)] border-2 bg-[var(--surface-card)] p-6 sm:p-7 text-center shadow-2xl transition-[color,background-color,border-color,opacity,transform,box-shadow] overflow-hidden"
        style={{
          borderColor: isSevere ? "oklch(0.65 0.22 25)" : "oklch(0.75 0.18 70)",
        }}
      >
        {/* Top Emergency Beacon */}
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 shadow-lg"
          style={{
            background: isSevere ? "oklch(0.26 0.12 25)" : "oklch(0.26 0.10 70)",
            borderColor: isSevere ? "oklch(0.65 0.22 25)" : "oklch(0.75 0.18 70)",
            color: isSevere ? "oklch(0.96 0.20 25)" : "oklch(0.96 0.16 70)",
          }}
        >
          <TbAlertTriangle className="h-7 w-7" strokeWidth={2} />
        </div>

        {/* Severity Badge */}
        <span
          className="rounded-full px-3 py-0.5 font-mono text-xs font-black uppercase tracking-widest border shadow-xs"
          style={
            isSevere
              ? {
                  background: "oklch(0.26 0.12 25)",
                  borderColor: "oklch(0.65 0.22 25)",
                  color: "oklch(0.96 0.20 25)",
                }
              : {
                  background: "oklch(0.26 0.10 70)",
                  borderColor: "oklch(0.65 0.18 70)",
                  color: "oklch(0.96 0.16 70)",
                }
          }
        >
          {severity.toUpperCase()} KINEMATIC IMPACT EVENT
        </span>

        {/* Main Alert Headline */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[var(--tracking-24)] sm:tracking-[var(--tracking-32)] text-[var(--color-text)]">
            Fall Detected
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)]">
            Emergency response protocol initiated · Confirm wearer safety immediately
          </p>
        </div>

        {/* Telemetry Metric Snapshot Strip */}
        <div className="w-full grid grid-cols-2 gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-3 text-left font-mono text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <TbMapPin className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={1.85} />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--color-text-muted)] uppercase">GPS Location</div>
              <div className="font-semibold text-[var(--color-text)] truncate">
                {activeFall.latitude && activeFall.longitude
                  ? `${activeFall.latitude.toFixed(4)}, ${activeFall.longitude.toFixed(4)}`
                  : "Awaiting GNSS fix"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <TbGauge className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.85} />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--color-text-muted)] uppercase">Impact Vector</div>
              <div className="font-semibold text-[var(--color-text)] truncate">
                {activeFall.tiltAngle ? `${activeFall.tiltAngle}° Repose` : "High-G Shock"}
              </div>
            </div>
          </div>
        </div>

        {/* Inline Error Feedback */}
        {error ? (
          <div
            role="alert"
            className="w-full rounded-[var(--btn-radius)] border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        ) : null}

        {/* Action Controls */}
        <div className="mt-1 flex w-full flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleUserOkay}
            disabled={busy}
            className="flex-1 min-h-[var(--btn-height)] flex whitespace-nowrap items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-emerald-600 dark:border-emerald-500 bg-transparent py-2.5 px-4 font-bold text-sm text-emerald-700 dark:text-emerald-400 transition-colors hover:bg-emerald-600 dark:hover:bg-emerald-500 hover:text-white dark:hover:text-slate-950 cursor-pointer disabled:opacity-50"
          >
            <TbCircleCheck className="text-lg" strokeWidth={1.85} />
            <span>
              {busy && pendingAction === "confirmed_false_alarm"
                ? "Confirming Safe..."
                : "I'm Safe · False Alarm"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleAlertReceived}
            disabled={busy}
            className="flex-1 min-h-[var(--btn-height)] flex whitespace-nowrap items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-destructive)] bg-[var(--action-destructive)] py-2.5 px-4 font-bold text-sm text-white transition-colors hover:bg-transparent hover:text-[var(--action-destructive)] cursor-pointer disabled:opacity-50"
          >
            <TbUrgent className="text-lg" strokeWidth={1.85} />
            <span>
              {busy && pendingAction === "resolved"
                ? "Dispatching SOS..."
                : "Confirm Alert · Dispatch SOS"}
            </span>
          </button>
        </div>

        {/* Safety Protocol & Contact Information */}
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
          <TbPhone className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={1.85} />
          <span>
            Designated contact{" "}
            <strong className="text-[var(--color-text)]">
              {user?.emergencyContactName || "Rescue Coordinator"}
            </strong>{" "}
            will receive automatic dispatch telemetry.
          </span>
        </div>
      </div>
    </div>
  );
}
