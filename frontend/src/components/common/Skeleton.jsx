import React from "react";

/* =========================================================================
   1. BASE SHIMMER SKELETON
   ========================================================================= */
export function Skeleton({ className = "", rounded = "rounded-[var(--radius-md)]" }) {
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
    <div className="relative flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
      <div>
        {/* Top Row: Icon Box & Live Status Pill */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Skeleton className="h-10 w-10 shrink-0" rounded="rounded-[var(--radius-sm)]" />
            <Skeleton className="h-3.5 w-20" rounded="rounded-md" />
          </div>
          <Skeleton className="h-5 w-14 shrink-0" rounded="rounded-full" />
        </div>

        {/* Metric Value */}
        <div className="mb-3 flex min-h-[38px] items-baseline gap-2">
          <Skeleton className="h-8 w-16" rounded="rounded-md" />
          <Skeleton className="h-3.5 w-8" rounded="rounded-md" />
        </div>

        {/* Recessed Trace Screen Placeholder (matches StatCard h-[86px]) */}
        <Skeleton
          className="mb-3 h-[86px] w-full"
          rounded="rounded-[var(--radius-card-inner)]"
        />
      </div>

      {/* Bottom Summary Strip */}
      <div className="grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-2.5">
        <Skeleton className="h-3.5 w-full" rounded="rounded-md" />
        <Skeleton className="h-3.5 w-full" rounded="rounded-md" />
        <Skeleton className="h-3.5 w-full" rounded="rounded-md" />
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
      className="flex h-full min-h-[var(--dash-card-min-height)] flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
      role="status"
      aria-label="Loading satellite radar and GPS fix"
    >
      {/* Map Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] p-4 sm:p-5">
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
      <div className="relative flex min-h-[var(--map-min-height)] w-full flex-1 items-center justify-center overflow-hidden bg-[var(--color-surface-alt)]">
        <div className="absolute inset-0 bg-[radial-gradient(oklch(0.75_0.14_175/0.12)_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] to-transparent pointer-events-none" />

        {/* Center Map Loading Indicator */}
        <div className="relative flex flex-col items-center gap-3 text-center">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-teal-500/35 bg-teal-500/10">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Loading GPS map…
          </span>
        </div>
      </div>

      {/* Map Footer Bar */}
      <div className="flex shrink-0 items-center justify-between border-t border-[var(--color-border)] p-3 px-4 sm:px-5">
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
    <div className="flex items-center justify-between rounded-[var(--tile-radius)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10" rounded="rounded-[var(--radius-md)]" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-32" rounded="rounded-md" />
          <Skeleton className="h-3 w-44" rounded="rounded-md" />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Skeleton className="h-7 w-16" rounded="rounded-[var(--btn-radius)]" />
        <Skeleton className="h-7 w-8" rounded="rounded-[var(--btn-radius)]" />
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
            <Skeleton className="h-9 w-full" rounded="rounded-[var(--radius-md)]" />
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
          className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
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
            <Skeleton className="h-6 w-20" rounded="rounded-[var(--btn-radius)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================================================
   10. ACTIVITY STRIP SKELETON (Dashboard Bottom Row)
   ========================================================================= */
export function ActivityStripSkeleton() {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--surface-card)] px-4 py-3 shadow-[var(--shadow-card)]"
      role="status"
      aria-label="Loading today's trail activity"
    >
      <div className="flex flex-wrap items-center gap-4">
        <Skeleton className="h-4 w-28" rounded="rounded-md" />
        <Skeleton className="h-4 w-20" rounded="rounded-md" />
        <Skeleton className="h-4 w-20" rounded="rounded-md" />
        <Skeleton className="hidden sm:block h-4 w-20" rounded="rounded-md" />
      </div>
      <Skeleton className="h-7 w-28" rounded="rounded-[var(--btn-radius)]" />
    </div>
  );
}

/* =========================================================================
   11. PAIR SCANNER SKELETON (Settings Hardware Pairing Lazy Fallback)
   ========================================================================= */
export function PairScannerSkeleton() {
  return (
    <div
      className="mb-5 rounded-2xl border border-teal-400/20 bg-teal-400/5 p-4 space-y-3"
      role="status"
      aria-label="Loading hardware pairing scanner"
    >
      <Skeleton className="h-4 w-44" rounded="rounded-md" />
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-64" rounded="rounded-md" />
        <Skeleton className="h-3 w-56" rounded="rounded-md" />
        <Skeleton className="h-3 w-60" rounded="rounded-md" />
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Skeleton className="h-9 w-36" rounded="rounded-[var(--radius-md)]" />
        <Skeleton className="h-9 w-40" rounded="rounded-[var(--radius-md)]" />
      </div>
    </div>
  );
}

/* =========================================================================
   12. RESCUE QUEUE SKELETON (ActiveRescueQueueModal Initial Load)
   ========================================================================= */
export function RescueQueueSkeleton() {
  return (
    <div
      className="p-6 space-y-4"
      role="status"
      aria-label="Loading active rescue sessions"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-40" rounded="rounded-md" />
        <Skeleton className="h-5 w-24" rounded="rounded-full" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Skeleton className="h-28 w-full" rounded="rounded-[var(--radius-md)]" />
        <Skeleton className="h-28 w-full" rounded="rounded-[var(--radius-md)]" />
      </div>
      <Skeleton className="h-3.5 w-48" rounded="rounded-md" />
    </div>
  );
}
