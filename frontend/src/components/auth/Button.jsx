export default function Button({
  variant = "primary",
  type = "button",
  children,
  className = "",
  ...props
}) {
  const baseButtonLayout = `
    flex w-full
    h-[var(--btn-height)]
    items-center justify-center
    rounded-[var(--btn-radius)]
    border-[1.5px]
    px-[var(--btn-padding-x)]
    text-[var(--font-size-sm)]
    font-semibold tracking-[0.02em]
    shadow-none
    transition-colors duration-120 ease-out
    active:translate-y-px
    disabled:cursor-not-allowed
    disabled:opacity-50
  `;

  const variants = {
    // Swiss high-contrast primary action with instant invert hover
    primary: `
      ${baseButtonLayout}
      gap-[var(--btn-gap)]
      border-[var(--action-primary)]
      bg-[var(--action-primary)]
      text-[var(--text-on-action)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Crisp bordered secondary action with instant invert hover
    secondary: `
      ${baseButtonLayout}
      gap-[var(--space-3)]
      border-[var(--border-strong)]
      bg-[var(--surface-card)]
      text-[var(--text-primary)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Secondary brand accent
    blue: `
      ${baseButtonLayout}
      gap-[var(--btn-gap)]
      border-[var(--color-secondary)]
      bg-[var(--color-secondary)]
      text-white
      hover:border-[var(--text-primary)]
      hover:bg-transparent
      hover:text-[var(--text-primary)]
    `,

    // High-contrast outline (e.g. OAuth / secondary flows)
    outline: `
      ${baseButtonLayout}
      gap-[var(--space-3)]
      border-[var(--border-strong)]
      bg-transparent
      text-[var(--text-primary)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Subtle flat button
    light: `
      ${baseButtonLayout}
      gap-[var(--btn-gap)]
      border-[var(--border-default)]
      bg-[var(--color-bg-alt)]
      text-[var(--color-text)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Destructive high-contrast action
    danger: `
      ${baseButtonLayout}
      gap-[var(--btn-gap)]
      border-[var(--action-destructive)]
      bg-[var(--action-destructive)]
      text-white
      hover:bg-transparent
      hover:text-[var(--action-destructive)]
    `,

    // Bordered destructive ghost
    ghost: `
      ${baseButtonLayout}
      gap-[var(--btn-gap)]
      border-[var(--action-destructive)]/50
      bg-transparent
      text-[var(--text-error)]
      hover:border-[var(--action-destructive)]
      hover:bg-[var(--action-destructive)]
      hover:text-white
    `,
  };

  return (
    <button
      type={type}
      {...props}
      className={`${variants[variant] || variants.primary} ${className}`.trim()}
    >
      {children}
    </button>
  );
}
