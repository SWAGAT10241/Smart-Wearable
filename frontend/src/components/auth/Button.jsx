const BASE = `
  flex h-12 w-full items-center justify-center gap-2.5 rounded-xl px-5
  text-[15px] font-semibold transition
  focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--focus-ring)]
  active:scale-[0.99]
  disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100
`;

const VARIANTS = {
  primary: `
    bg-[var(--action-primary)] text-[var(--text-on-action)]
    shadow-[0_6px_16px_rgba(16,185,129,0.22)]
    hover:bg-[var(--action-primary-hover)]
  `,
  secondary: `
    border border-[var(--border-default)] bg-[var(--surface-card)]
    text-[var(--text-primary)] shadow-sm
    hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]
  `,
  blue: `
    bg-[var(--color-secondary-600)] text-white shadow-sm
    hover:bg-[var(--color-secondary-700)]
  `,
  outline: `
    border border-[var(--border-default)] bg-[var(--surface-card)]
    text-[var(--text-primary)] shadow-sm
    hover:border-[var(--border-focus)] hover:bg-[var(--surface-elevated)]
  `,
  light: `
    bg-[var(--surface-elevated)] text-[var(--text-primary)]
    hover:bg-[var(--surface-hover)]
  `,
  danger: `
    bg-[var(--action-destructive)] text-white
    shadow-[0_6px_16px_rgba(229,72,77,0.22)]
    hover:bg-[var(--action-destructive-hover)]
  `,
  ghost: `
    bg-[var(--surface-error)] text-[var(--text-error)]
    hover:bg-[var(--action-destructive)] hover:text-white
  `,
};

export default function Button({
  variant = "primary",
  type = "button",
  children,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      {...props}
      className={`${BASE} ${VARIANTS[variant] || VARIANTS.primary} ${className}`.trim()}
    >
      {children}
    </button>
  );
}
