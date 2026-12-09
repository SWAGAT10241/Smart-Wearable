import { useState, lazy, Suspense } from "react";
import { TbCheck, TbCopy, TbNavigation } from "react-icons/tb";

// Island Architecture: Lazy load heavy MapLibre GL bundle only when component is rendered
const LiveMap = lazy(() => import("../LiveMap"));

function MapLoadingFallback() {
  return (
    <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-2 bg-[var(--color-surface-alt)]">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
      <span className="font-mono text-[10px] tracking-wider text-[var(--color-text-muted)] uppercase font-semibold">
        INITIALIZING TACTICAL MAP…
      </span>
    </div>
  );
}

export default function LiveLocationCard({ loc, trail, hasLocation, locationUpdatedText }) {
  const [copied, setCopied] = useState(false);

  const coordsText = hasLocation
    ? `${Number(loc.latitude).toFixed(5)}, ${Number(loc.longitude).toFixed(5)}`
    : "--, --";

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

  return (
    <section
      data-tour="live-map"
      className="flex h-full min-h-[var(--dash-card-min-height)] flex-col rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[var(--card-padding)] shadow-[var(--shadow-card)] transition-all"
    >
      {/* Header with Tactical GNSS Status */}
      <div className="mb-[var(--space-3)] flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TbNavigation className="h-5 w-5 text-teal-400 shrink-0" strokeWidth={1.85} />
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-text)]">
            Live Field Location
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {hasLocation ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase border shadow-xs"
              style={{
                background: "oklch(0.24 0.10 155)",
                borderColor: "oklch(0.60 0.18 155)",
                color: "oklch(0.96 0.16 155)",
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: "oklch(0.85 0.22 155)" }}
              />
              <span>3D FIX ACTIVE</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--color-text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-text-muted)]" />
              <span>ACQUIRING GNSS</span>
            </span>
          )}

          <span className="hidden sm:inline-flex items-center text-xs font-medium text-[var(--color-text-secondary)]">
            {locationUpdatedText}
          </span>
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
          <span className="font-mono text-xs font-bold text-teal-400 tracking-wider">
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
            className={`flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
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
}
