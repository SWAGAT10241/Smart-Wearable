const SIZE_CLASSES = {
  sm: "inline-flex w-auto h-8 px-3 text-xs gap-1.5 rounded-[var(--btn-radius-sm)]",
  md: "inline-flex w-auto h-10 px-4 text-sm gap-2 rounded-[var(--btn-radius)]",
  lg: "flex w-full h-[var(--btn-height)] px-[var(--btn-padding-x)] text-[var(--font-size-sm)] gap-[var(--btn-gap)] rounded-[var(--btn-radius-lg)]",
};

export default function Button({
  variant = "primary",
  size = "lg",
  type = "button",
  children,
  className = "",
  ...props
}) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.lg;
  const baseButtonLayout = `
    ${sizeClass}
    items-center justify-center
    border-[1.5px]
    font-semibold tracking-[0.02em]
    shadow-none
    transition-[color,background-color,border-color,transform] duration-120 ease-out
    active:translate-y-px active:scale-[0.98]
    disabled:cursor-not-allowed
    disabled:opacity-50
  `;

  const variants = {
    // Primary: solid brand fill, highest contrast
    primary: `
      ${baseButtonLayout}
      border-[var(--action-primary)]
      bg-[var(--action-primary)]
      text-[var(--text-on-action)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Secondary: crisp 1.5px bordered supporting action
    secondary: `
      ${baseButtonLayout}
      border-[var(--border-strong)]
      bg-transparent
      text-[var(--text-primary)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Tertiary: borderless subtle utility/dismiss action
    tertiary: `
      ${baseButtonLayout}
      border-transparent
      bg-transparent
      text-[var(--text-secondary)]
      hover:bg-[var(--surface-hover)]
      hover:text-[var(--text-primary)]
    `,

    // Secondary brand accent
    blue: `
      ${baseButtonLayout}
      border-[var(--color-secondary-500)]
      bg-[var(--color-secondary-500)]
      text-white
      hover:border-[var(--text-primary)]
      hover:bg-transparent
      hover:text-[var(--text-primary)]
    `,

    // High-contrast outline (e.g. OAuth / secondary flows)
    outline: `
      ${baseButtonLayout}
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
      border-[var(--border-default)]
      bg-[var(--color-bg-alt)]
      text-[var(--color-text)]
      hover:border-[var(--text-primary)]
      hover:bg-[var(--text-primary)]
      hover:text-[var(--surface-canvas)]
    `,

    // Destructive primary action
    danger: `
      ${baseButtonLayout}
      border-[var(--action-destructive)]
      bg-[var(--action-destructive)]
      text-white
      hover:bg-transparent
      hover:text-[var(--action-destructive)]
    `,

    // Destructive subtle ghost
    ghost: `
      ${baseButtonLayout}
      border-transparent
      bg-transparent
      text-[var(--text-error)]
      hover:border-[var(--action-destructive)]/40
      hover:bg-[var(--action-destructive)]/10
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
