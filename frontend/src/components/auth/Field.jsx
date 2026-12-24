import { useId, useState } from "react";
import { FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";

export default function Field({ label, className = "", hint, error, ...props }) {
  const generatedId = useId();
  const inputId = props.id || props.name || generatedId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = props.type === "password";
  const isEmail = props.type === "email";
  const inputType = isPassword && showPassword ? "text" : props.type;
  const hasIcon = isEmail || isPassword;
  const describedBy = error
    ? `${inputId}-error`
    : hint
      ? `${inputId}-hint`
      : undefined;

  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-[13px] font-semibold text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {hasIcon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 items-center text-[18px] text-[var(--text-muted)]">
            {isEmail ? <FiMail /> : <FiLock />}
          </span>
        )}

        <input
          id={inputId}
          {...props}
          type={inputType}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`
            h-12 w-full rounded-xl border bg-[var(--surface-card)] px-3.5 text-[15px]
            text-[var(--text-primary)] outline-none transition
            placeholder:text-[var(--text-muted)]
            focus:border-[var(--border-focus)] focus:ring-4 focus:ring-[var(--focus-ring)]
            disabled:cursor-not-allowed disabled:opacity-60
            ${
              error
                ? "border-[var(--border-error)]"
                : "border-[var(--border-default)] hover:border-[var(--border-strong)]"
            }
            ${hasIcon ? "pl-11" : ""}
            ${isPassword ? "pr-12" : ""}
          `}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[18px] text-[var(--text-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            {showPassword ? <FiEyeOff /> : <FiEye />}
          </button>
        )}
      </div>

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--text-error)]"
        >
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
