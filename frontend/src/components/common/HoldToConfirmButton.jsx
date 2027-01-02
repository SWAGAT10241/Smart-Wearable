import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_HOLD_MS = 1000;

/**
 * Cross-platform Hold-to-Confirm button (web).
 * - Prevents accidental taps on high-stakes safety actions (SOS cancel, unpair).
 * - GPU-only `transform: scaleX(...)` progressive fill; smoothly drains on early release.
 * - Full pointer (mouse/touch) and keyboard (`Space`/`Enter`) support.
 */
export default function HoldToConfirmButton({
  children,
  onConfirm,
  holdMs = DEFAULT_HOLD_MS,
  disabled = false,
  variant = "danger",
  className = "",
  ariaLabel,
  title,
  fillClassName,
  onHoldStateChange,
  ...rest
}) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);
  const holdingRef = useRef(false);
  const firedRef = useRef(false);

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancelHold = useCallback(() => {
    clearHoldTimer();
    if (holdingRef.current) {
      holdingRef.current = false;
      setHolding(false);
      if (typeof onHoldStateChange === "function") onHoldStateChange(false);
    }
  }, [clearHoldTimer, onHoldStateChange]);

  const startHold = useCallback(() => {
    if (disabled || holdingRef.current) return;
    firedRef.current = false;
    holdingRef.current = true;
    setHolding(true);
    if (typeof onHoldStateChange === "function") onHoldStateChange(true);

    clearHoldTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (!holdingRef.current) return;
      holdingRef.current = false;
      firedRef.current = true;
      setHolding(false);
      if (typeof onHoldStateChange === "function") onHoldStateChange(false);
      if (typeof onConfirm === "function") onConfirm();
    }, holdMs);
  }, [clearHoldTimer, disabled, holdMs, onConfirm, onHoldStateChange]);

  useEffect(() => {
    if (disabled) {
      cancelHold();
    }
  }, [disabled, cancelHold]);

  useEffect(() => {
    return () => clearHoldTimer();
  }, [clearHoldTimer]);

  const handlePointerDown = (e) => {
    // Only respond to primary pointer button for mouse events
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (typeof e.currentTarget?.setPointerCapture === "function" && e.pointerId != null) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors in synthetic events / tests
      }
    }
    startHold();
  };

  const handlePointerEnd = () => {
    cancelHold();
  };

  const handleKeyDown = (e) => {
    if (e.repeat) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      cancelHold();
    }
  };

  const defaultFill =
    variant === "safe"
      ? "bg-emerald-600/25 dark:bg-emerald-400/25"
      : variant === "primary"
        ? "bg-[oklch(1_0_0/0.25)]"
        : "bg-[oklch(0_0_0/0.26)]";

  const baseTone =
    variant === "safe"
      ? "border-emerald-600 dark:border-emerald-500 bg-transparent text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/10 dark:hover:bg-emerald-500/10"
      : variant === "primary"
        ? "border-(--action-primary) bg-(--action-primary) text-(--text-on-action)"
        : "border-(--action-destructive) bg-(--action-destructive) text-white";

  const fillStyle = {
    transform: holding ? "scaleX(1)" : "scaleX(0)",
    transformOrigin: "left center",
    transitionDuration: holding ? `${holdMs}ms` : "220ms",
    transitionTimingFunction: holding ? "linear" : "cubic-bezier(0.22, 1, 0.36, 1)",
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      title={title || `Hold ${(holdMs / 1000).toFixed(holdMs % 1000 === 0 ? 0 : 1)}s to confirm`}
      data-holding={holding ? "true" : "false"}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handlePointerEnd}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: "none" }}
      className={`tg-hold-btn relative inline-flex min-h-[var(--btn-height,2.75rem)] select-none items-center justify-center overflow-hidden rounded-(--btn-radius) border-[1.5px] px-4 py-2 text-sm font-bold transition-[opacity,transform,colors] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--surface-card) active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${baseTone} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        style={fillStyle}
        className={`tg-hold-fill pointer-events-none absolute inset-0 transition-transform motion-reduce:transition-none ${fillClassName || defaultFill}`}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}
