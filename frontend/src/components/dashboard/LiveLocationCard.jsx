import { FiMapPin } from "react-icons/fi";
import LiveMap from "../LiveMap";

export default function LiveLocationCard({ loc, trail, hasLocation, locationUpdatedText }) {
  return (
    <section className="flex h-full min-h-[380px] flex-col rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)]">
      <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Live Location
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            GPS position and recorded trail
          </p>
        </div>

        <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              hasLocation ? "bg-[var(--status-optimal)]" : "bg-[var(--text-muted)]"
            }`}
          />
          {locationUpdatedText}
        </span>
      </div>

      <div className="tg-map-shell min-h-[280px] flex-1 rounded-[16px] border border-[var(--border-default)]">
        <LiveMap
          latitude={loc?.latitude}
          longitude={loc?.longitude}
          trail={trail}
        />
      </div>

      <div className="mt-3 flex shrink-0 items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <FiMapPin aria-hidden="true" className="text-[14px] text-[var(--text-accent)]" />
          Current position
        </span>

        <span className="truncate font-mono text-[13px] font-semibold text-[var(--text-primary)]">
          {hasLocation
            ? `${Number(loc.latitude).toFixed(5)}, ${Number(loc.longitude).toFixed(5)}`
            : "Waiting for GPS fix"}
        </span>
      </div>
    </section>
  );
}
