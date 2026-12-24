export default function PageHeader({ title, subtitle, right, children }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-pretty text-[26px] font-bold leading-tight tracking-[-0.025em] text-[var(--text-primary)]">
          {title}
        </h1>

        {(subtitle || children) && (
          <div className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
            {subtitle}
            {children}
          </div>
        )}
      </div>

      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
