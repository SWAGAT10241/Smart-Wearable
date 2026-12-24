export default function SectionCard({ title, children, className = "" }) {
  return (
    <section
      className={`
        rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)]
        p-5 shadow-[var(--shadow-card)]
        ${className}
      `}
    >
      {title && (
        <h3 className="mb-4 text-[17px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          {title}
        </h3>
      )}

      {children}
    </section>
  );
}
