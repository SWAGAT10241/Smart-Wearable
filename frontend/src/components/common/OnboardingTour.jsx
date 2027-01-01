import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  TbActivityHeartbeat,
  TbAlertTriangle,
  TbArrowLeft,
  TbArrowRight,
  TbCircleCheck,
  TbCompass,
  TbDeviceWatch,
  TbFlame,
  TbLayoutDashboard,
  TbNavigation,
  TbRefresh,
  TbSearch,
  TbShieldCheck,
  TbX,
} from "react-icons/tb";
import { useAuth } from "../../context/AuthContext";
import { useDevices } from "../../context/DeviceContext";
import { useDialogFocusRestore } from "../../hooks/useDialogFocusRestore";
import {
  ONBOARDING_STEPS,
  TOUR_OPEN_EVENT,
  completeTour,
  dismissTour,
  getInactivityDays,
  getTourResumeStep,
  markTourActivity,
  pauseTourAtStep,
  shouldAutoStartTour,
} from "../../lib/onboardingTour";
import {
  READINESS_UPDATED_EVENT,
  dismissReturningRecheck,
  evaluateSafetyReadiness,
  recordSafetyCheckIn,
} from "../../lib/safetyReadiness";

const SPOTLIGHT_PADDING = 8;

const STEP_ICONS = {
  "wearable-status": TbDeviceWatch,
  "command-search": TbSearch,
  "vitals-grid": TbActivityHeartbeat,
  "live-map": TbNavigation,
  "recent-events": TbAlertTriangle,
  "navigation-controls": TbLayoutDashboard,
};

function computeTargetRect(targetName) {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(`[data-tour="${targetName}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    el,
    top: Math.max(8, rect.top - SPOTLIGHT_PADDING),
    left: Math.max(8, rect.left - SPOTLIGHT_PADDING),
    width: rect.width + SPOTLIGHT_PADDING * 2,
    height: rect.height + SPOTLIGHT_PADDING * 2,
  };
}

function computePopoverStyle(targetRect) {
  if (typeof window === "undefined" || !targetRect) {
    return {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const vw =
    (typeof document !== "undefined" && document.documentElement?.clientWidth) ||
    window.innerWidth ||
    1024;
  const vh =
    (typeof document !== "undefined" && document.documentElement?.clientHeight) ||
    window.innerHeight ||
    768;
  const cardWidth = Math.min(390, vw - 24);
  const gap = 14;

  const spaceRight = vw - (targetRect.left + targetRect.width);
  const spaceBelow = vh - (targetRect.top + targetRect.height);
  const spaceAbove = targetRect.top;

  let top;
  let left;

  if (targetRect.width < 320 && spaceRight >= cardWidth + gap + 16) {
    left = targetRect.left + targetRect.width + gap;
    top = Math.min(Math.max(16, targetRect.top), Math.max(16, vh - 300));
  } else if (spaceBelow >= 280) {
    top = targetRect.top + targetRect.height + gap;
    left = Math.min(Math.max(12, targetRect.left), Math.max(12, vw - cardWidth - 12));
  } else if (spaceAbove >= 280) {
    top = Math.max(16, targetRect.top - 270 - gap);
    left = Math.min(Math.max(12, targetRect.left), Math.max(12, vw - cardWidth - 12));
  } else {
    return {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: `${cardWidth}px`,
    };
  }

  return {
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
    width: `${cardWidth}px`,
  };
}

/**
 * Interactive guided tour following 60-30-10 matte semantic styling:
 * 60% matte card/copy, 30% elevated hint/progress surfaces, 10% action-primary accent.
 */
export default function OnboardingTour() {
  const location = useLocation();
  const navigate = useNavigate();

  const auth = useAuth({ optional: true }) || {};
  const user = auth.user;
  const deviceCtx = useDevices({ optional: true }) || {};
  const devices = useMemo(() => deviceCtx.devices || [], [deviceCtx.devices]);
  const selectedDevice = deviceCtx.selectedDevice || null;

  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [triggerReason, setTriggerReason] = useState("first_visit");
  const [viewMode, setViewMode] = useState("tour"); // "tour" | "recheck"
  const [readinessVersion, setReadinessVersion] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const hasAutoEvaluatedRef = useRef(false);
  const tourDialogRef = useRef(null);
  const skipFocusRestoreRef = useRef(false);

  useDialogFocusRestore(isOpen, { skipRestoreRef: skipFocusRestoreRef });

  useEffect(() => {
    if (isOpen) {
      const id = requestAnimationFrame(() => {
        tourDialogRef.current?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [isOpen, viewMode]);

  const userId = user?.id || user?._id || null;
  const currentStep = ONBOARDING_STEPS[stepIndex] || ONBOARDING_STEPS[0];
  const StepIcon = STEP_ICONS[currentStep.target] || TbDeviceWatch;

  useEffect(() => {
    const onUpdated = () => setReadinessVersion((v) => v + 1);
    window.addEventListener(READINESS_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(READINESS_UPDATED_EVENT, onUpdated);
  }, []);

  const readiness = useMemo(() => {
    void readinessVersion;
    return evaluateSafetyReadiness({
      user,
      devices,
      selectedDevice,
    });
  }, [user, devices, selectedDevice, readinessVersion]);

  const awayDays = Math.max(
    readiness.daysAway || 0,
    getInactivityDays({ user }),
  );

  const handleClose = useCallback(
    (mode) => {
      setIsOpen(false);
      setTargetRect(null);
      if (triggerReason === "returning_inactive" && mode === "dismiss") {
        dismissReturningRecheck({ user });
      }
      if (mode === "complete") {
        completeTour(Date.now(), undefined, userId);
      } else {
        dismissTour(Date.now(), undefined, userId);
      }
    },
    [userId, triggerReason, user],
  );

  const handleConfirmReturningRecheck = useCallback(() => {
    recordSafetyCheckIn({ user });
    setIsOpen(false);
    setTargetRect(null);
    completeTour(Date.now(), undefined, userId);
  }, [user, userId]);

  const handleNext = useCallback(() => {
    if (stepIndex >= ONBOARDING_STEPS.length - 1) {
      handleClose("complete");
    } else {
      setStepIndex((idx) => idx + 1);
    }
  }, [stepIndex, handleClose]);

  const handlePrev = useCallback(() => {
    setStepIndex((idx) => Math.max(0, idx - 1));
  }, []);

  useEffect(() => {
    if (!userId) {
      hasAutoEvaluatedRef.current = false;
      return;
    }
    if (location.pathname !== "/dashboard") {
      // Allow clean resume when navigating back from Settings or History
      hasAutoEvaluatedRef.current = false;
      return;
    }
    if (hasAutoEvaluatedRef.current) return;
    hasAutoEvaluatedRef.current = true;
    const { shouldStart, reason } = shouldAutoStartTour({ user: { id: userId } });
    if (shouldStart) {
      const nextReason = reason || "first_visit";
      setTriggerReason(nextReason);
      if (nextReason === "returning_inactive") {
        setViewMode("recheck");
        setStepIndex(0);
      } else {
        setViewMode("tour");
        setStepIndex(getTourResumeStep({ user: { id: userId } }));
      }
      setIsOpen(true);
    } else {
      markTourActivity(Date.now(), undefined, userId);
    }
  }, [userId, location.pathname]);

  useEffect(() => {
    const onManualStart = (event) => {
      const reason = event?.detail?.reason || "manual";
      if (location.pathname !== "/dashboard") {
        navigate("/dashboard");
      }
      setTriggerReason(reason);
      setViewMode("tour");
      setStepIndex(0);
      setIsOpen(true);
    };
    window.addEventListener(TOUR_OPEN_EVENT, onManualStart);
    return () => window.removeEventListener(TOUR_OPEN_EVENT, onManualStart);
  }, [location.pathname, navigate]);

  const syncTargetPosition = useCallback(() => {
    if (!isOpen || viewMode !== "tour") {
      setTargetRect(null);
      return;
    }
    const measured = computeTargetRect(currentStep.target);
    if (measured?.el && typeof measured.el.scrollIntoView === "function") {
      try {
        measured.el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      } catch {
        try {
          measured.el.scrollIntoView(false);
        } catch {
          // Safe fallback
        }
      }
    }
    setTargetRect(
      measured
        ? {
            top: measured.top,
            left: measured.left,
            width: measured.width,
            height: measured.height,
          }
        : null,
    );
  }, [isOpen, viewMode, currentStep.target]);

  useLayoutEffect(() => {
    if (!isOpen || viewMode !== "tour") {
      setTargetRect(null);
      return;
    }
    syncTargetPosition();
    const timer = setTimeout(syncTargetPosition, 220);
    window.addEventListener("resize", syncTargetPosition);
    window.addEventListener("scroll", syncTargetPosition, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", syncTargetPosition);
      window.removeEventListener("scroll", syncTargetPosition, true);
    };
  }, [isOpen, viewMode, stepIndex, syncTargetPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose("dismiss");
      } else if (viewMode === "tour" && e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (viewMode === "tour" && e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, viewMode, handleClose, handleNext, handlePrev]);

  if (!isOpen) return null;

  const progressPct = Math.round(((stepIndex + 1) / ONBOARDING_STEPS.length) * 100);
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;
  const popoverStyle = viewMode === "recheck" ? computePopoverStyle(null) : computePopoverStyle(targetRect);
  const hasWearable = Boolean(selectedDevice || devices.some((d) => d?.status === "active"));

  const handleInteractiveAction = () => {
    if (currentStep.actionEvent) {
      // Advance cleanly instead of closing/completing the rest of the guide
      setStepIndex((idx) => Math.min(idx + 1, ONBOARDING_STEPS.length - 1));
      window.dispatchEvent(new CustomEvent(currentStep.actionEvent));
      return;
    }
    if (currentStep.actionRoute) {
      skipFocusRestoreRef.current = true;
      const nextStep = Math.min(stepIndex + 1, ONBOARDING_STEPS.length - 1);
      pauseTourAtStep(nextStep, Date.now(), undefined, userId);
      setIsOpen(false);
      setTargetRect(null);
      navigate(currentStep.actionRoute);
    }
  };

  if (viewMode === "recheck") {
    return (
      <div
        ref={tourDialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="TrailGuard Returning Operator Safety Check"
        className="fixed inset-0 z-[130] pointer-events-auto outline-none"
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Dismiss returning safety check"
          className="fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm transition-opacity duration-200 cursor-default"
          onClick={() => handleClose("dismiss")}
        />

        <div
          style={popoverStyle}
          className="fixed z-[135] w-[min(430px,calc(100vw-24px))] max-h-[85vh] overflow-y-auto rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 text-[var(--color-text)] shadow-2xl animate-card-entrance motion-reduce:animate-none"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-amber-700 dark:text-amber-400">
                <TbRefresh className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                <span>WELCOME BACK{awayDays > 0 ? ` · ${awayDays}D AWAY` : ""}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-text-secondary)]">
                <TbFlame className="h-3 w-3 text-teal-600 dark:text-teal-400" strokeWidth={1.85} aria-hidden="true" />
                <span>
                  {readiness.bestStreak > 0 ? `Best ${readiness.bestStreak}d streak` : "New streak"}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleClose("dismiss")}
              aria-label="Close returning check"
              className="flex h-9 w-9 -mr-1.5 -mt-1.5 shrink-0 items-center justify-center rounded-[var(--btn-radius)] border border-transparent bg-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
            >
              <TbX className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>

          <h2 className="mt-3 text-base font-bold tracking-tight text-[var(--color-text)]">
            Pre-Trail Safety Re-Check
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Quick readiness verification before heading back out — confirm your emergency contact, paired wearable, and check-in status.
          </p>

          <div className="mt-3.5 space-y-2">
            {readiness.quests.map((quest) => (
              <div
                key={quest.id}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-2"
              >
                <div className="flex min-w-0 items-start gap-2">
                  {quest.completed ? (
                    <TbCircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" strokeWidth={1.9} />
                  ) : (
                    <TbShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.9} />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--color-text)]">
                      {quest.label}
                    </p>
                    <p className="text-xs leading-snug text-[var(--color-text-secondary)]">
                      {quest.detail}
                    </p>
                  </div>
                </div>

                {quest.actionRoute && !quest.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      setTargetRect(null);
                      navigate(quest.actionRoute);
                    }}
                    className="min-h-9 shrink-0 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    {quest.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3.5">
            <button
              type="button"
              onClick={() => {
                setViewMode("tour");
                setStepIndex(0);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-transparent px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <TbCompass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
              <span>Replay 6-Step Guide</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmReturningRecheck}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)] cursor-pointer"
            >
              <TbCircleCheck className="h-4 w-4" strokeWidth={1.85} />
              <span>Confirm Ready &amp; Check In</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={tourDialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="TrailGuard Interactive Control Tour"
      className="fixed inset-0 z-[130] pointer-events-auto outline-none"
    >
      {/* Dimmed Backdrop (when target isn't spotlighted) */}
      {!targetRect && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Dismiss guided tour"
          className="fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm transition-opacity duration-200 cursor-default"
          onClick={() => handleClose("dismiss")}
        />
      )}

      {/* Clean Matte Spotlight Cutout (zero neon glow) */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none rounded-[var(--card-radius)] border-2 border-[var(--action-primary)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{
            top: `${targetRect.top}px`,
            left: `${targetRect.left}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
            boxShadow: "0 0 0 9999px oklch(0.11 0.01 240 / 0.68)",
          }}
        />
      )}

      {/* Matte Coachmark Popover (60% card, 30% elevated hint/track, 10% primary CTA) */}
      <div
        key={currentStep.id}
        style={popoverStyle}
        className="fixed z-[135] max-h-[85vh] overflow-y-auto rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 text-[var(--color-text)] shadow-2xl transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] animate-card-entrance motion-reduce:animate-none motion-reduce:transition-none"
      >
        {/* Top Row: Step Tag + Returning Badge + Dismiss */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-[var(--color-text-secondary)]">
              <StepIcon
                className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
                strokeWidth={1.85}
                aria-hidden="true"
              />
              <span>{currentStep.badge}</span>
            </span>

            {triggerReason === "returning_inactive" && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">
                <TbRefresh className="h-3 w-3" strokeWidth={1.85} aria-hidden="true" />
                <span>Welcome back</span>
              </span>
            )}

            {currentStep.id === "wearable-status" && (
              <span
                className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono text-xs font-semibold ${
                  hasWearable
                    ? "border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-400"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                }`}
              >
                <span>{hasWearable ? "Wearable Paired" : "Setup Pending"}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleClose("dismiss")}
            aria-label="Close guided tour"
            className="flex h-9 w-9 -mr-1.5 -mt-1.5 shrink-0 items-center justify-center rounded-[var(--btn-radius)] border border-transparent bg-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <TbX className="h-4 w-4" strokeWidth={1.85} />
          </button>
        </div>

        {/* Step Progress Bar + Clickable Dots */}
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--action-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center" aria-label="Jump to guide step">
            {ONBOARDING_STEPS.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Go to step ${idx + 1}: ${step.title}`}
                className="group flex h-8 items-center justify-center px-1 cursor-pointer rounded-[var(--btn-radius)]"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    idx === stepIndex
                      ? "w-4 bg-[var(--action-primary)]"
                      : "w-1.5 bg-[var(--border-strong)] group-hover:bg-[var(--color-text-muted)]"
                  }`}
                />
              </button>
            ))}
          </div>

          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-text-muted)]">
            {stepIndex + 1}/{ONBOARDING_STEPS.length}
          </span>
        </div>

        {/* Step Title & Explanation */}
        <h2 className="mt-3.5 text-base font-bold tracking-tight text-[var(--color-text)]">
          {currentStep.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {currentStep.description}
        </p>

        {/* Quiet Structural Control Hint (30% tier, neutral readable contrast) */}
        <div className="mt-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-xs text-[var(--color-text-secondary)]">
          {currentStep.controlHint}
        </div>

        {/* Optional Quick-Try Action */}
        {currentStep.actionLabel && (
          <button
            type="button"
            onClick={handleInteractiveAction}
            className="mt-3 inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-transparent px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <TbCompass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
            <span>{currentStep.actionLabel}</span>
          </button>
        )}

        {/* Navigation Footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3.5">
          <button
            type="button"
            onClick={() => handleClose("dismiss")}
            className="rounded-[var(--btn-radius)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <TbArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)] cursor-pointer"
            >
              {isLastStep ? (
                <>
                  <TbCircleCheck className="h-4 w-4" strokeWidth={1.85} />
                  <span>Finish Guide</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
