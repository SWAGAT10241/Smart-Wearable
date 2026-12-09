import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  PiArrowLeft,
  PiArrowRight,
  PiArrowsClockwise,
  PiCheckCircle,
  PiHeartbeat,
  PiMagnifyingGlass,
  PiNavigationArrow,
  PiPlay,
  PiStack,
  PiWarningCircle,
  PiWatch,
  PiX,
} from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  ONBOARDING_STEPS,
  TOUR_OPEN_EVENT,
  completeTour,
  dismissTour,
  markTourActivity,
  shouldAutoStartTour,
} from "../../lib/onboardingTour";

const SPOTLIGHT_PADDING = 8;

const STEP_ICONS = {
  "wearable-status": PiWatch,
  "command-search": PiMagnifyingGlass,
  "vitals-grid": PiHeartbeat,
  "live-map": PiNavigationArrow,
  "recent-events": PiWarningCircle,
  "navigation-controls": PiStack,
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

  // Prefer placing right of narrow left sidebar cards on desktop
  const spaceRight = vw - (targetRect.left + targetRect.width);
  const spaceBelow = vh - (targetRect.top + targetRect.height);
  const spaceAbove = targetRect.top;

  let top;
  let left;

  if (targetRect.width < 320 && spaceRight >= cardWidth + gap + 16) {
    left = targetRect.left + targetRect.width + gap;
    top = Math.min(Math.max(16, targetRect.top), Math.max(16, vh - 290));
  } else if (spaceBelow >= 270) {
    top = targetRect.top + targetRect.height + gap;
    left = Math.min(Math.max(12, targetRect.left), Math.max(12, vw - cardWidth - 12));
  } else if (spaceAbove >= 270) {
    top = Math.max(16, targetRect.top - 260 - gap);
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
 * Interactive animated spotlight walkthrough for first-time operators and returning users (7+ days).
 * Uses GPU-accelerated transform/opacity transitions (`cubic-bezier(0.16, 1, 0.3, 1)`) and zero external deps.
 */
export default function OnboardingTour() {
  const location = useLocation();
  const navigate = useNavigate();

  let auth = {};
  try {
    auth = useAuth() || {};
  } catch {
    auth = {};
  }
  const user = auth.user;

  let themeState = { isDark: true };
  try {
    const ctx = useTheme();
    if (ctx) themeState = ctx;
  } catch {
    themeState = { isDark: true };
  }
  const { isDark } = themeState;

  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [triggerReason, setTriggerReason] = useState("first_visit");
  const [targetRect, setTargetRect] = useState(null);
  const hasAutoEvaluatedRef = useRef(false);

  const userId = user?.id || user?._id || null;
  const currentStep = ONBOARDING_STEPS[stepIndex] || ONBOARDING_STEPS[0];
  const StepIcon = STEP_ICONS[currentStep.target] || PiWatch;

  const handleClose = useCallback((mode) => {
    setIsOpen(false);
    setTargetRect(null);
    if (mode === "complete") {
      completeTour();
    } else {
      dismissTour();
    }
  }, []);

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

  // Auto-trigger once per session for new accounts / first dashboard visits or returning inactive (30+ days) operators
  useEffect(() => {
    if (!userId) {
      hasAutoEvaluatedRef.current = false;
      return;
    }
    if (location.pathname !== "/dashboard") return;
    if (hasAutoEvaluatedRef.current) return;
    hasAutoEvaluatedRef.current = true;
    const { shouldStart, reason } = shouldAutoStartTour({ user: { id: userId } });
    if (shouldStart) {
      setTriggerReason(reason || "first_visit");
      setStepIndex(0);
      setIsOpen(true);
    } else {
      markTourActivity();
    }
  }, [userId, location.pathname]);

  // Listen for manual replay triggers from Sidebar, DashboardHeader, or Command Palette
  useEffect(() => {
    const onManualStart = (event) => {
      const reason = event?.detail?.reason || "manual";
      if (location.pathname !== "/dashboard") {
        navigate("/dashboard");
      }
      setTriggerReason(reason);
      setStepIndex(0);
      setIsOpen(true);
    };
    window.addEventListener(TOUR_OPEN_EVENT, onManualStart);
    return () => window.removeEventListener(TOUR_OPEN_EVENT, onManualStart);
  }, [location.pathname, navigate]);

  // Measure target element & keep spotlight aligned on resize / scroll / step switch
  const syncTargetPosition = useCallback(() => {
    if (!isOpen) return;
    const measured = computeTargetRect(currentStep.target);
    if (measured?.el && typeof measured.el.scrollIntoView === "function") {
      try {
        measured.el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      } catch {
        try {
          measured.el.scrollIntoView(false);
        } catch {
          // Safe fallback in restricted/non-DOM environments
        }
      }
    }
    setTargetRect(measured ? {
      top: measured.top,
      left: measured.left,
      width: measured.width,
      height: measured.height,
    } : null);
  }, [isOpen, currentStep.target]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    syncTargetPosition();
    const timer = setTimeout(syncTargetPosition, 220);
    window.addEventListener("resize", syncTargetPosition);
    window.addEventListener("scroll", syncTargetPosition, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", syncTargetPosition);
      window.removeEventListener("scroll", syncTargetPosition, true);
    };
  }, [isOpen, stepIndex, syncTargetPosition]);

  // Keyboard navigation (ArrowLeft / ArrowRight / Escape)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose("dismiss");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose, handleNext, handlePrev]);

  if (!isOpen) return null;

  const progressPct = Math.round(((stepIndex + 1) / ONBOARDING_STEPS.length) * 100);
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;
  const popoverStyle = computePopoverStyle(targetRect);

  const handleInteractiveAction = () => {
    if (currentStep.actionEvent) {
      handleClose("complete");
      window.dispatchEvent(new CustomEvent(currentStep.actionEvent));
      return;
    }
    if (currentStep.actionRoute) {
      handleClose("complete");
      navigate(currentStep.actionRoute);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TrailGuard Interactive Control Tour"
      className="fixed inset-0 z-[130] pointer-events-auto"
    >
      {/* Dimmed Backdrop (clicks outside dismisses safely if no spotlight cutout) */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-[2px] transition-opacity duration-300"
          onClick={() => handleClose("dismiss")}
        />
      )}

      {/* Animated Morphing Spotlight Frame */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none rounded-2xl border-2 border-teal-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{
            top: `${targetRect.top}px`,
            left: `${targetRect.left}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
            boxShadow:
              "0 0 0 9999px oklch(0.11 0.01 240 / 0.72), 0 0 28px oklch(0.78 0.14 175 / 0.35)",
          }}
        />
      )}

      {/* Interactive Coachmark Card */}
      <div
        key={currentStep.id}
        style={popoverStyle}
        className={`fixed z-[135] max-h-[85vh] overflow-y-auto rounded-2xl border p-5 shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] animate-card-entrance motion-reduce:animate-none motion-reduce:transition-none ${
          isDark
            ? "border-slate-700 bg-[#0b1322] text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        {/* Top Bar: Step Badge + Returning/New Banner + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-teal-500/40 bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-teal-400">
              <StepIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{currentStep.badge}</span>
            </span>
            {triggerReason === "returning_inactive" && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                <PiArrowsClockwise className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Welcome back</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleClose("dismiss")}
            aria-label="Skip guided tour"
            className={`flex h-7 w-7 items-center justify-center rounded-[var(--btn-radius)] border border-transparent transition-colors cursor-pointer ${
              isDark
                ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                : "text-slate-500 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            <PiX className="h-4 w-4" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="mt-3 flex items-center gap-2">
          <div
            className={`h-1.5 flex-1 overflow-hidden rounded-full ${
              isDark ? "bg-slate-800" : "bg-slate-200"
            }`}
          >
            <div
              className="h-full rounded-full bg-teal-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            {stepIndex + 1}/{ONBOARDING_STEPS.length}
          </span>
        </div>

        {/* Title & Explanation */}
        <h2 className="mt-3.5 text-base font-bold tracking-tight">
          {currentStep.title}
        </h2>
        <p
          className={`mt-1.5 text-xs leading-relaxed ${
            isDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
          {currentStep.description}
        </p>

        {/* Interactive Control Hint Pill */}
        <div
          className={`mt-3 rounded-lg border px-3 py-2 font-mono text-[11px] ${
            isDark
              ? "border-slate-800 bg-[#070D1B] text-cyan-300"
              : "border-slate-200 bg-slate-50 text-cyan-800"
          }`}
        >
          {currentStep.controlHint}
        </div>

        {/* Optional Interactive Try-It Shortcut */}
        {currentStep.actionLabel && (
          <button
            type="button"
            onClick={handleInteractiveAction}
            className={`mt-3 inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              isDark
                ? "border-teal-400 bg-transparent text-teal-300 hover:bg-teal-400 hover:text-slate-950"
                : "border-teal-700 bg-transparent text-teal-800 hover:bg-teal-700 hover:text-white"
            }`}
          >
            <PiPlay className="h-3.5 w-3.5" />
            <span>{currentStep.actionLabel}</span>
          </button>
        )}

        {/* Step Navigation Footer */}
        <div
          className={`mt-4 flex items-center justify-between gap-2 border-t pt-3.5 ${
            isDark ? "border-slate-800" : "border-slate-200"
          }`}
        >
          <button
            type="button"
            onClick={() => handleClose("dismiss")}
            className={`rounded-[var(--btn-radius)] px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
              isDark ? "text-slate-400 hover:bg-slate-800 hover:text-white" : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className={`inline-flex items-center gap-1 rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  isDark
                    ? "border-slate-600 text-slate-200 hover:border-white hover:bg-white hover:text-slate-950"
                    : "border-slate-400 text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <PiArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className={`inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                isDark
                  ? "border-[var(--action-primary)] bg-[var(--action-primary)] text-slate-950 hover:border-white hover:bg-white hover:text-slate-950"
                  : "border-slate-900 bg-slate-900 text-white hover:bg-transparent hover:text-slate-900"
              }`}
            >
              {isLastStep ? (
                <>
                  <PiCheckCircle className="h-4 w-4" />
                  <span>Finish Guide</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <PiArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
