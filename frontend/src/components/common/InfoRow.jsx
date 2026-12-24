export default function InfoRow({ label, value, badge }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 py-3 text-sm">
      <span className="font-medium text-[var(--text-secondary)]">{label}</span>
      <span className="flex items-center gap-2 text-right font-medium text-[var(--text-primary)]">
        {value}
        {badge && (
          <span className="rounded-full border border-[var(--border-accent)] bg-[var(--surface-accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--text-accent)]">
            {badge}
          </span>
        )}
      </span>
    </div>
  );
}
