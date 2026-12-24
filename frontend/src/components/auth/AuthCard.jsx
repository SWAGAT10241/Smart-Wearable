export default function AuthCard({ children, className = "" }) {
  return (
    <div
      className={`
        w-full rounded-[22px] border border-[var(--border-default)]
        bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card-lg)]
        sm:p-8
        ${className}
      `}
    >
      {children}
    </div>
  );
}
