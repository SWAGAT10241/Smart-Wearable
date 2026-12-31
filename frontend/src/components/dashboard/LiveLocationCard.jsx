import { useEffect, useState, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import {
  TbCheck,
  TbCopy,
  TbMaximize,
  TbMinimize,
  TbNavigation,
} from "react-icons/tb";

// Island Architecture: Lazy load heavy MapLibre GL bundle only when component is rendered
const LiveMap = lazy(() => import("../LiveMap"));

function MapLoadingFallback() {
  return (
    <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-2 bg-[var(--color-surface-alt)]">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
      <span className="font-mono text-xs tracking-wider text-[var(--color-text-muted)] uppercase font-semibold">
        INITIALIZING MAP…
      </span>
    </div>
  );
}

export default function LiveLocationCard({
  loc,
  trail,
  hasLocation,
  locationUpdatedText,
}) {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const coordsText = hasLocation
    ? `${Number(loc.latitude).toFixed(5)}, ${Number(loc.longitude).toFixed(5)}`
    : "--, --";

  useEffect(() => {
    if (!isExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    const resizeTimer = setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 60);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(resizeTimer);
    };
  }, [isExpanded]);

  const handleCopy = async () => {
    if (!hasLocation) return;
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is blocked
    }
  };

  const cardContent = (
    <section
      data-tour="live-map"
      role={isExpanded ? "dialog" : undefined}
      aria-modal={isExpanded ? "true" : undefined}
      aria-label={isExpanded ? "Expanded live field location map" : undefined}
      className={
        isExpanded
          ? "fixed inset-2 sm:inset-5 md:inset-6 z-[110] flex flex-col rounded-[var(--card-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] p-3 sm:p-4 shadow-2xl"
          : "flex h-full min-h-[var(--dash-card-min-height)] flex-col rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[var(--card-padding)] shadow-[var(--shadow-card)] transition-colors"
      }
    >
      {/* Header with GNSS Status & Expand Control */}
      <div className="mb-[var(--space-3)] flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TbNavigation
            className="h-5 w-5 text-teal-500 dark:text-teal-400 shrink-0"
            strokeWidth={1.85}
          />
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-text)]">
            Live Field Location
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasLocation ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-xs font-bold tracking-wider uppercase border"
              style={{
                background: "oklch(0.58 0.17 155 / 0.14)",
                borderColor: "oklch(0.58 0.17 155 / 0.35)",
                color: "oklch(0.58 0.17 155)",
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: "oklch(0.65 0.19 155)" }}
              />
              <span>3D FIX</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-xs font-semibold border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--color-text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-text-muted)]" />
              <span>ACQUIRING GNSS</span>
            </span>
          )}

          {locationUpdatedText && (
            <span className="hidden sm:inline-flex items-center text-xs font-medium text-[var(--color-text-secondary)]">
              {locationUpdatedText}
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? "Collapse map view" : "Expand map view"}
            title={isExpanded ? "Collapse map (Esc)" : "Expand map"}
            className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
          >
            {isExpanded ? (
              <TbMinimize className="h-4 w-4" strokeWidth={1.85} />
            ) : (
              <TbMaximize className="h-4 w-4" strokeWidth={1.85} />
            )}
          </button>
        </div>
      </div>

      {/* Map Canvas with Lenis scroll prevention */}
      <div
        data-lenis-prevent="true"
        className="min-h-0 flex-1 overflow-hidden rounded-[var(--radius-card-inner)] border border-[var(--color-border)] bg-[var(--color-surface-alt)]"
      >
        <Suspense fallback={<MapLoadingFallback />}>
          <LiveMap
            latitude={loc?.latitude}
            longitude={loc?.longitude}
            trail={trail}
          />
        </Suspense>
      </div>

      {/* Coordinate Telemetry Strip */}
      <div className="mt-[var(--space-3)] flex shrink-0 items-center justify-between gap-3 rounded-[var(--radius-card-inner)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-[var(--space-4)] py-[var(--space-2)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 tracking-wider">
            WGS84:
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums text-[var(--color-text)] truncate">
            {coordsText}
          </span>
        </div>

        {hasLocation && (
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer ${
              copied
                ? "border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-action)]"
                : "border-[var(--border-strong)] text-[var(--color-text)] hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)]"
            }`}
            aria-label="Copy coordinates to clipboard"
            title="Copy coordinates to clipboard"
          >
            {copied ? (
              <>
                <TbCheck className="text-sm" strokeWidth={1.85} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <TbCopy className="text-sm" strokeWidth={1.85} />
                <span>Copy Lat/Lng</span>
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );

  if (isExpanded && typeof document !== "undefined") {
    return (
      <>
        <div
          className="h-full min-h-[var(--dash-card-min-height)] rounded-[var(--card-radius)] border border-dashed border-[var(--border-default)] bg-[var(--surface-elevated)]/40"
          aria-hidden="true"
        />
        {createPortal(
          <>
            <div
              className="fixed inset-0 z-[105] bg-[oklch(0_0_0/0.60)] backdrop-blur-sm"
              onClick={() => setIsExpanded(false)}
              aria-hidden="true"
            />
            {cardContent}
          </>,
          document.body,
        )}
      </>
    );
  }

  return cardContent;
}
