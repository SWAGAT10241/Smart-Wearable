import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  TbArrowBackUp,
  TbAward,
  TbChevronDown,
  TbChevronUp,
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
 * Compact Dashboard Readiness, Safety Check-In Streak & Returning-Operator Strip.
 * Follows 60-30-10 matte semantic styling without cluttering live telemetry above the fold.
 */
export default function TrailReadinessStrip({
  user,
  devices = [],
  selectedDevice = null,
  lastSeen = null,
}) {
  const [version, setVersion] = useState(0);
  const [manualExpanded, setManualExpanded] = useState(null);
  const [dismissUndoState, setDismissUndoState] = useState(null);

  const userId = user?.id || user?._id || null;

  useEffect(() => {
    if (!dismissUndoState) return undefined;
    const timer = setTimeout(() => setDismissUndoState(null), 10000);
    return () => clearTimeout(timer);
  }, [dismissUndoState]);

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

  const isExpanded = manualExpanded !== null ? manualExpanded : readiness.needsRecheck;

  const handleCheckIn = () => {
    recordSafetyCheckIn({ user });
    setVersion((v) => v + 1);
  };

  const handleDismissRecheck = () => {
    const prevSnapshot = dismissReturningRecheck({ user });
    setDismissUndoState(prevSnapshot);
    setManualExpanded(false);
    setVersion((v) => v + 1);
  };

  const handleUndoDismissRecheck = () => {
    if (!dismissUndoState) return;
    restoreReturningRecheck({ user, previousState: dismissUndoState });
    setDismissUndoState(null);
    setManualExpanded(true);
    setVersion((v) => v + 1);
  };

  return (
    <section
      aria-label="Trail Readiness and Check-in Streak"
      className="shrink-0 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--surface-card)] px-4 py-2.5 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Readiness Progress Pill */}
          <span className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 font-semibold text-[var(--color-text)]">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                readiness.isTrailReady ? "bg-[var(--status-optimal)]" : "bg-amber-500"
              }`}
            />
            <span className="tabular-nums">
              Readiness: {readiness.completedCount}/{readiness.totalCount} ({readiness.readinessScore}%)
            </span>
          </span>

          {/* Safety Check-in Streak Pill */}
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--color-text-secondary)] tabular-nums">
            <TbFlame
              className={`h-3.5 w-3.5 shrink-0 ${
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
          </span>

          {/* Returning after 7+ days prompt */}
          {readiness.needsRecheck && (
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              <TbRefresh className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
              <span>
                Welcome back ({readiness.daysAway}d away) — confirm contact &amp; wearable before heading out
              </span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readiness.checkedInToday ? (
            <button
              type="button"
              onClick={handleCheckIn}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)] cursor-pointer"
            >
              <TbCircleCheck className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Verify Check-In</span>
            </button>
          ) : (
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
              <TbCircleCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
              <span>Checked in today</span>
            </span>
          )}

          {readiness.needsRecheck && (
            <button
              type="button"
              onClick={handleDismissRecheck}
              className="inline-flex min-h-9 items-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-transparent px-2.5 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
            >
              Dismiss
            </button>
          )}

          {!readiness.needsRecheck && dismissUndoState && (
            <button
              type="button"
              onClick={handleUndoDismissRecheck}
              className="relative inline-flex min-h-9 items-center gap-1 overflow-hidden rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer animate-undo-enter motion-reduce:animate-none"
            >
              <span
                aria-hidden="true"
                className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[var(--action-primary)]"
                style={{ "--undo-duration": "10s" }}
              />
              <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Undo Dismiss</span>
            </button>
          )}

          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls="trail-readiness-quests"
            onClick={() => setManualExpanded(!isExpanded)}
            className="inline-flex min-h-9 items-center gap-1 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <span>Quests</span>
            {isExpanded ? (
              <TbChevronUp className="h-3.5 w-3.5" strokeWidth={1.85} />
            ) : (
              <TbChevronDown className="h-3.5 w-3.5" strokeWidth={1.85} />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          id="trail-readiness-quests"
          className="mt-3 space-y-3 border-t border-[var(--border-default)] pt-3"
        >
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {readiness.quests.map((quest) => (
              <div
                key={quest.id}
                className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-2.5"
              >
                <div className="flex items-start gap-2">
                  {quest.completed ? (
                    <TbCircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" strokeWidth={1.9} />
                  ) : (
                    <TbShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.9} />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--color-text)]">{quest.label}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-text-secondary)]">
                      {quest.detail}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  {quest.actionType === "checkin" ? (
                    quest.completed ? (
                      <span className="font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-400">
                        VERIFIED
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCheckIn}
                        className="inline-flex min-h-9 items-center rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-on-action)] hover:bg-[var(--action-primary-hover)] cursor-pointer"
                      >
                        {quest.actionLabel}
                      </button>
                    )
                  ) : (
                    <Link
                      to={quest.actionRoute}
                      className="inline-flex min-h-9 items-center rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-text)] hover:bg-[var(--surface-hover)]"
                    >
                      {quest.actionLabel}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--color-text-secondary)]">
              <TbAward className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
              <span>Milestones:</span>
            </span>
            {readiness.milestones.map((m) => (
              <span
                key={m.id}
                className={`rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  m.unlocked
                    ? "border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-400"
                    : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--color-text-muted)]"
                }`}
              >
                {m.unlocked ? "✓ " : ""}
                {m.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
