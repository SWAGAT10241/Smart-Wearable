import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  TbArrowBackUp,
  TbCircleCheck,
  TbFlame,
  TbRefresh,
  TbShieldCheck,
} from "react-icons/tb";
import {
  READINESS_UPDATED_EVENT,
  dismissReturningRecheck,
  evaluateSafetyReadiness,
  recordSafetyCheckIn,
  recordSessionPresence,
  restoreReturningRecheck,
} from "../../lib/safetyReadiness";

/**
 * Compact header dropdown for Trail Readiness & Safety Check-In Streak.
 * Keeps the main Dashboard viewport 100% focused on live safety telemetry
 * while keeping setup status, streaks, and daily check-in one click away.
 */
export default function ReadinessMenu({
  user,
  devices = [],
  selectedDevice = null,
  lastSeen = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [dismissUndoState, setDismissUndoState] = useState(null);
  const containerRef = useRef(null);

  const userId = user?.id || user?._id || null;

  useEffect(() => {
    if (!userId) return;
    recordSessionPresence({ user });
    setVersion((v) => v + 1);
  }, [userId, user]);

  useEffect(() => {
    const onUpdated = () => setVersion((v) => v + 1);
    window.addEventListener(READINESS_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(READINESS_UPDATED_EVENT, onUpdated);
  }, []);

  useEffect(() => {
    if (!dismissUndoState) return undefined;
    const timer = setTimeout(() => setDismissUndoState(null), 10000);
    return () => clearTimeout(timer);
  }, [dismissUndoState]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const readiness = useMemo(() => {
    void version;
    return evaluateSafetyReadiness({
      user,
      devices,
      selectedDevice,
      lastSeen,
    });
  }, [user, devices, selectedDevice, lastSeen, version]);

  if (!userId) return null;

  const handleCheckIn = () => {
    recordSafetyCheckIn({ user });
    setVersion((v) => v + 1);
  };

  const handleDismissRecheck = () => {
    const prevSnapshot = dismissReturningRecheck({ user });
    setDismissUndoState(prevSnapshot);
    setVersion((v) => v + 1);
  };

  const handleUndoDismissRecheck = () => {
    if (!dismissUndoState) return;
    restoreReturningRecheck({ user, previousState: dismissUndoState });
    setDismissUndoState(null);
    setVersion((v) => v + 1);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Trail Readiness ${readiness.completedCount} of ${readiness.totalCount} (${readiness.readinessScore}%)`}
        title={`Readiness: ${readiness.completedCount}/${readiness.totalCount} (${readiness.readinessScore}%)`}
        className="inline-flex min-h-11 sm:min-h-10 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 text-xs font-semibold text-[var(--color-text)] transition-[color,background-color,border-color,transform] duration-120 active:scale-[0.98] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${
            readiness.isTrailReady ? "bg-[var(--status-optimal)]" : "bg-amber-500"
          }`}
        />
        <TbShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" strokeWidth={1.85} />
        <span className="hidden sm:inline text-[var(--color-text-secondary)]">Setup</span>
        <span className="font-mono text-sm font-semibold tabular-nums">
          {readiness.completedCount}/{readiness.totalCount}
        </span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Trail Readiness and Check-in Streak"
          className="absolute right-0 z-50 mt-2 w-[min(340px,calc(100vw-2rem))] rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--surface-card)] p-3.5 shadow-[var(--shadow-card)]"
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-default)] pb-2.5">
            <div>
              <p className="text-sm font-bold text-[var(--color-text)] tabular-nums">
                Readiness: {readiness.completedCount}/{readiness.totalCount} ({readiness.readinessScore}%)
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-[var(--color-text-secondary)] tabular-nums">
                <TbFlame
                  className={`h-3 w-3 shrink-0 ${
                    readiness.currentStreak > 0
                      ? "text-teal-600 dark:text-teal-400"
                      : "text-[var(--color-text-muted)]"
                  }`}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span>
                  {readiness.currentStreak > 0
                    ? `${readiness.currentStreak}d safety streak`
                    : "Start safety streak"}
                  {readiness.bestStreak > 1 ? ` · Best ${readiness.bestStreak}d` : ""}
                </span>
              </p>
            </div>

            {readiness.checkedInToday ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--btn-radius)] border border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 px-2 py-1 text-xs font-semibold text-[var(--status-optimal)]">
                <TbCircleCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span>Checked In</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleCheckIn}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-2.5 py-1 text-xs font-bold text-[var(--text-on-action)] transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
              >
                <TbShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span>Check In</span>
              </button>
            )}
          </div>

          {readiness.needsRecheck && (
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-400">
              <span className="inline-flex items-center gap-1.5">
                <TbRefresh className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span>Welcome back ({readiness.daysAway}d away)</span>
              </span>
              <button
                type="button"
                onClick={handleDismissRecheck}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {dismissUndoState && (
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]">
              <span>Reminder hidden</span>
              <button
                type="button"
                onClick={handleUndoDismissRecheck}
                className="inline-flex items-center gap-1 font-semibold text-[var(--action-primary)] cursor-pointer"
              >
                <TbArrowBackUp className="h-3 w-3" />
                <span>Undo</span>
              </button>
            </div>
          )}

          <ul className="space-y-1.5">
            {readiness.quests.map((quest) => (
              <li
                key={quest.id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/60 px-2.5 py-2 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      quest.completed ? "bg-[var(--status-optimal)]" : "bg-amber-500"
                    }`}
                  />
                  <span className="truncate font-medium text-[var(--color-text)]">
                    {quest.label}
                  </span>
                </div>
                {quest.actionType === "checkin" ? (
                  quest.completed ? (
                    <span className="shrink-0 font-mono text-xs font-semibold text-[var(--status-optimal)]">
                      Done
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCheckIn}
                      className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      Check In
                    </button>
                  )
                ) : (
                  <Link
                    to={quest.actionRoute}
                    onClick={() => setIsOpen(false)}
                    className="shrink-0 text-xs font-semibold text-[var(--action-primary)] hover:underline"
                  >
                    {quest.actionLabel}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
