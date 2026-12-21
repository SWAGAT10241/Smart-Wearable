import { useState } from "react";
import { PiDownloadSimple, PiDeviceMobile } from "react-icons/pi";
import { usePwaInstall } from "../../hooks/usePwaInstall";

/**
 * Compact PWA install trigger for the Landing hero.
 * Shows the native 1-click install prompt when supported (Chrome/Edge/Android),
 * or an expandable Share -> Add to Home Screen guide on iOS Safari.
 */
export default function InstallAppButton({ className = "" }) {
  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [showIosTip, setShowIosTip] = useState(false);

  if (isInstalled || (!canInstall && !isIos)) {
    return null;
  }

  if (canInstall) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={promptInstall}
          className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/80 px-3.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--action-primary)] hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
        >
          <PiDownloadSimple className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install App on Device</span>
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={showIosTip}
        onClick={() => setShowIosTip((prev) => !prev)}
        className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/80 px-3.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--action-primary)] hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
      >
        <PiDeviceMobile className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Add to Home Screen</span>
      </button>
      {showIosTip && (
        <p
          role="note"
          className="mt-2 max-w-[380px] rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          In Safari, tap <strong>Share</strong> and choose{" "}
          <strong>Add to Home Screen</strong> to install TrailGuard.
        </p>
      )}
    </div>
  );
}
