import { useEffect, useState } from "react";
import { PiArrowsClockwise, PiX } from "react-icons/pi";
import { SW_UPDATE_EVENT } from "../../registerServiceWorker";

export default function PwaUpdateBanner() {
  const [registration, setRegistration] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const handleUpdate = (event) => {
      setRegistration(event.detail?.registration || null);
      setVisible(true);
    };

    window.addEventListener(SW_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(SW_UPDATE_EVENT, handleUpdate);
  }, []);

  if (!visible) return null;

  const handleRefresh = () => {
    const waiting = registration?.waiting;
    if (waiting && typeof waiting.postMessage === "function") {
      waiting.postMessage({ type: "SKIP_WAITING" });
    }
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[85] flex w-[min(360px,calc(100vw-2rem))] items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg"
    >
      <PiArrowsClockwise
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-[var(--action-primary)]"
      />
      <p className="min-w-0 flex-1 text-xs font-medium text-[var(--text-primary)]">
        A new version of TrailGuard is ready.
      </p>
      <button
        type="button"
        onClick={handleRefresh}
        className="inline-flex shrink-0 items-center rounded-[var(--radius-xs)] bg-[var(--action-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--text-on-action)] transition-[background-color,transform] active:scale-[0.98] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
      >
        Refresh
      </button>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Dismiss update notification"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-secondary)] transition-[color,background-color] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
      >
        <PiX aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
