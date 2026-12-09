import React from "react";

/* =========================================================================
   1. BASE SHIMMER SKELETON
   ========================================================================= */
export function Skeleton({ className = "", rounded = "rounded-xl" }) {
  return (
    <div
      className={`relative overflow-hidden bg-slate-200/90 dark:bg-slate-800/80 ${rounded} ${className}`}
      aria-hidden="true"
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/50 dark:via-white/10 to-transparent pointer-events-none" />
    </div>
  );
}

/* =========================================================================
   2. STAT CARD SKELETON (Dashboard Metrics)
   Zero Layout Shift mirror of StatCard.jsx
   ========================================================================= */
export function StatCardSkeleton() {
  return (
    <div className="relative flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] min-h-[160px]">
      {/* Top Row: Icon Box & Live Status Pill */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
        <Skeleton className="h-5 w-16" rounded="rounded-full" />
      </div>

      {/* Metric Value & Label */}
      <div className="mt-4 space-y-2">
        <div className="flex items-baseline gap-2">
          <Skeleton className="h-8 w-24" rounded="rounded-lg" />
          <Skeleton className="h-4 w-8" rounded="rounded-md" />
        </div>
        <Skeleton className="h-3 w-28" rounded="rounded-md" />
      </div>

      {/* Bottom Sparkline / Trace Placeholder */}
      <div className="mt-4 pt-2 border-t border-[var(--color-border)]">
        <Skeleton className="h-7 w-full" rounded="rounded-lg" />
      </div>
    </div>
  );
}

/* =========================================================================
   3. QUICK STATS GRID SKELETON (5 Metrics)
   ========================================================================= */
export function QuickStatsGridSkeleton({ count = 5 }) {
  return (
    <section
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-[var(--space-3-5)]"
      aria-label="Loading telemetry metrics"
      role="status"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <StatCardSkeleton key={idx} />
      ))}
    </section>
  );
}

/* =========================================================================
   4. LIVE MAP CARD SKELETON
   Zero Layout Shift mirror of LiveLocationCard.jsx
   ========================================================================= */
export function LiveMapSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
      role="status"
      aria-label="Loading satellite radar and GPS fix"
    >
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] p-4 sm:p-5">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-40" rounded="rounded-md" />
          <Skeleton className="h-3 w-56" rounded="rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-24" rounded="rounded-full" />
          <Skeleton className="h-7 w-20" rounded="rounded-full" />
        </div>
      </div>

      {/* Map Radar Canvas Placeholder */}
      <div className="relative h-[320px] sm:h-[380px] w-full bg-[var(--color-surface-alt)] overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(#2dd4bf15_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] to-transparent pointer-events-none" />

        {/* Center Target Crosshair & Radar Ping */}
        <div className="relative flex flex-col items-center gap-3 text-center">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-teal-500/30 bg-teal-500/10">
            <span className="h-3 w-3 rounded-full bg-teal-400 animate-pulse" />
            <span className="absolute h-full w-full rounded-full border border-teal-400/40 animate-ping opacity-60" />
          </div>
          <span className="font-mono text-xs text-teal-400 font-semibold tracking-wider uppercase">
            Acquiring GNSS Ephemeris…
          </span>
        </div>
      </div>

      {/* Map Footer Bar */}
      <div className="flex items-center justify-between border-t border-[var(--color-border)] p-3 px-4 sm:px-5">
        <Skeleton className="h-4 w-36" rounded="rounded-md" />
        <Skeleton className="h-4 w-28" rounded="rounded-md" />
      </div>
    </div>
  );
}

/* =========================================================================
   5. DEVICE CARD SKELETON (Settings Wearables Tab)
   Zero Layout Shift mirror of DeviceCard.jsx
   ========================================================================= */
export function DeviceCardSkeleton() {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-32" rounded="rounded-md" />
          <Skeleton className="h-3 w-44" rounded="rounded-md" />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Skeleton className="h-7 w-16" rounded="rounded-lg" />
        <Skeleton className="h-7 w-8" rounded="rounded-lg" />
      </div>
    </div>
  );
}

/* =========================================================================
   6. CHART CARD SKELETON (History Page)
   Zero Layout Shift mirror of ChartCard.jsx
   ========================================================================= */
export function ChartCardSkeleton({ className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-sm space-y-3.5 ${className}`}
    >
      {/* Chart Title and Metric Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-24" rounded="rounded-md" />
            <Skeleton className="h-4 w-20" rounded="rounded-full" />
          </div>
          <Skeleton className="h-3 w-20" rounded="rounded-md" />
        </div>
        <div className="space-y-1 text-right">
          <Skeleton className="h-6 w-12 ml-auto" rounded="rounded-md" />
          <Skeleton className="h-3 w-8 ml-auto" rounded="rounded-md" />
        </div>
      </div>

      {/* Chart Waveform Trace Box */}
      <Skeleton className="h-[204px] sm:h-[224px] w-full" rounded="rounded-md" />

      {/* Bottom Summary Stats */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--color-border)]">
        <Skeleton className="h-6 w-full" rounded="rounded-md" />
        <Skeleton className="h-6 w-full" rounded="rounded-md" />
        <Skeleton className="h-6 w-full" rounded="rounded-md" />
      </div>
    </div>
  );
}

/* =========================================================================
   7. RECENT EVENTS SKELETON (Dashboard Incident Monitor)
   Zero Layout Shift mirror of RecentEventsCard.jsx
   ========================================================================= */
export function RecentEventsSkeleton() {
  return (
    <div
      className="flex h-full min-h-[var(--dash-card-min-height)] flex-col rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[var(--card-padding)] shadow-[var(--shadow-card)] space-y-4"
      role="status"
      aria-label="Loading recent safety incidents"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5" rounded="rounded-md" />
          <Skeleton className="h-5 w-32" rounded="rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-20" rounded="rounded-full" />
          <Skeleton className="h-6 w-14" rounded="rounded-full" />
        </div>
      </div>

      {/* Incident List Rows */}
      <div className="flex-1 space-y-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex items-center justify-between rounded-[var(--radius-card-inner)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-3"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8" rounded="rounded-md" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" rounded="rounded-md" />
                <Skeleton className="h-3 w-40" rounded="rounded-md" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" rounded="rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   8. ACTIVITY SUMMARY SKELETON (Dashboard Bottom Strip)
   Zero Layout Shift mirror of ActivitySummary.jsx
   ========================================================================= */
export function ActivitySummarySkeleton() {
  return (
    <div
      className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
      role="status"
      aria-label="Loading daily activity summary"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
        <div className="space-y-1">
          <Skeleton className="h-5 w-36" rounded="rounded-md" />
          <Skeleton className="h-3 w-56" rounded="rounded-md" />
        </div>
        <Skeleton className="h-6 w-28" rounded="rounded-full" />
      </div>

      {/* 4-Column Metric Grid with Dividers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" rounded="rounded-md" />
              <Skeleton className="h-6 w-6" rounded="rounded-md" />
            </div>
            <Skeleton className="h-7 w-24" rounded="rounded-md" />
            <Skeleton className="h-3 w-32" rounded="rounded-md" />
            <Skeleton className="h-9 w-full" rounded="rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   9. INCIDENT TIMELINE SKELETON (History Page Fall Log)
   ========================================================================= */
export function IncidentTimelineSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading fall incident timeline">
      <div className="flex items-center gap-2 py-1">
        <Skeleton className="h-3 w-28" rounded="rounded-md" />
        <Skeleton className="h-4 w-16" rounded="rounded-full" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-20" rounded="rounded-md" />
              <Skeleton className="h-4 w-14" rounded="rounded-md" />
            </div>
            <Skeleton className="h-3 w-40" rounded="rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20" rounded="rounded-md" />
            <Skeleton className="h-5 w-16" rounded="rounded-md" />
            <Skeleton className="h-6 w-20" rounded="rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
