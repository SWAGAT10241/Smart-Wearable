export default function InfoRow({ label, value, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 rounded-[var(--radius-card-inner)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-3 py-3 text-sm">
      <span className="font-medium text-[var(--color-text-secondary)]">{label}</span>
      <span className="flex items-center gap-2 sm:text-right text-[var(--color-text)]">
        {value}
        {badge && (
          <span className="rounded-full border border-teal-600/25 dark:border-teal-400/25 bg-teal-500/10 px-2 py-0.5 text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
            {badge}
          </span>
        )}
      </span>
    </div>
  );
}
