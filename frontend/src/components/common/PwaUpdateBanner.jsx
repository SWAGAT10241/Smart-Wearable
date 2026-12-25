import { useEffect, useRef, useState } from "react";
import { PiArrowsClockwise, PiX } from "react-icons/pi";
import {
  SW_UPDATE_EVENT,
  clearPendingSwUpdate,
  getPendingSwUpdate,
} from "../../registerServiceWorker";

export default function PwaUpdateBanner() {
  const [registration, setRegistration] = useState(() => getPendingSwUpdate());
  const [visible, setVisible] = useState(() => Boolean(getPendingSwUpdate()));
  const [activating, setActivating] = useState(false);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const existing = getPendingSwUpdate();
    if (existing) {
      setRegistration(existing);
      setVisible(true);
    }

    const handleUpdate = (event) => {
      setRegistration(event.detail?.registration || null);
      setActivating(false);
      setVisible(true);
    };

    window.addEventListener(SW_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(SW_UPDATE_EVENT, handleUpdate);
  }, []);

  if (!visible) return null;

  const handleRefresh = () => {
    if (activating) return;
    const waiting = registration?.waiting;
    const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : null;

    if (waiting && typeof waiting.postMessage === "function" && sw?.addEventListener) {
      setActivating(true);
      const onControllerChange = () => {
        if (reloadingRef.current) return;
        reloadingRef.current = true;
        sw.removeEventListener("controllerchange", onControllerChange);
        clearPendingSwUpdate();
        window.location.reload();
      };
      sw.addEventListener("controllerchange", onControllerChange);
      waiting.postMessage({ type: "SKIP_WAITING" });
      return;
    }

    clearPendingSwUpdate();
    window.location.reload();
  };

  const handleDismiss = () => {
    clearPendingSwUpdate();
    setVisible(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[85] flex w-[min(360px,calc(100vw-2rem))] items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg"
    >
      <PiArrowsClockwise
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 text-[var(--action-primary)] ${activating ? "animate-spin" : ""}`}
      />
      <p className="min-w-0 flex-1 text-xs font-medium text-[var(--text-primary)]">
        {activating
          ? "Applying TrailGuard update…"
          : "A new version of TrailGuard is ready."}
      </p>
      <button
        type="button"
        onClick={handleRefresh}
        disabled={activating}
        className="inline-flex shrink-0 items-center rounded-[var(--radius-xs)] bg-[var(--action-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--text-on-action)] transition-[background-color,transform] active:scale-[0.98] hover:bg-[var(--action-primary-hover)] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
      >
        {activating ? "Updating…" : "Refresh"}
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss update notification"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-secondary)] transition-[color,background-color] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
      >
        <PiX aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
