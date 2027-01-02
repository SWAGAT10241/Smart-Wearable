import { useState } from "react";
import {
  PiCheckCircle,
  PiEnvelope,
  PiEye,
  PiEyeSlash,
  PiLockKey,
  PiWarning,
} from "react-icons/pi";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Field({
  label,
  error = "",
  className = "",
  onKeyDown,
  onKeyUp,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const isPassword = props.type === "password";
  const isEmail = props.type === "email";
  const inputType = isPassword && showPassword ? "text" : props.type;
  const inputId = props.id || props.name;
  const errorId = error && inputId ? `${inputId}-error` : undefined;
  const hasError = Boolean(error);

  const isEmailValid =
    isEmail && Boolean(props.value) && EMAIL_REGEX.test(String(props.value).trim());

  const handleKeyModifier = (e) => {
    if (isPassword && e.getModifierState) {
      setCapsLockActive(e.getModifierState("CapsLock"));
    }
  };

  const handleKeyDown = (e) => {
    handleKeyModifier(e);
    if (onKeyDown) onKeyDown(e);
  };

  const handleKeyUp = (e) => {
    handleKeyModifier(e);
    if (onKeyUp) onKeyUp(e);
  };

  return (
    <div className={`flex w-full flex-col gap-[var(--space-2)] ${className}`}>
      {label && (
        <label
          htmlFor={props.id || props.name}
          className="text-[var(--font-size-sm-alt)] font-medium text-[var(--color-text)]"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {(isEmail || isPassword) && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 z-10 flex -translate-y-1/2 items-center text-[19px] text-[var(--color-text-muted)]">
            {isEmail ? <PiEnvelope /> : <PiLockKey />}
          </span>
        )}

        <input
          id={inputId}
          {...props}
          type={inputType}
          aria-invalid={hasError ? "true" : props["aria-invalid"]}
          aria-describedby={errorId || props["aria-describedby"]}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          className={`
            h-[var(--input-height)] w-full rounded-[var(--input-radius)] border
            ${
              hasError
                ? "border-[var(--border-error)] focus:border-[var(--border-error)] focus:ring-[var(--border-error)]/20"
                : "border-[var(--color-border)] focus:border-[var(--color-accent)] focus:ring-[var(--color-accent)]/15"
            }
            bg-[var(--color-surface)] px-[var(--input-padding-x)] text-[15px] text-[var(--color-text)] focus-visible:outline-none
            transition-colors placeholder:text-[var(--color-text-muted)]
            focus-visible:ring-2 focus:ring-2
            disabled:cursor-not-allowed disabled:opacity-60
            ${isEmail || isPassword ? "pl-10" : ""}
            ${isPassword || (isEmail && isEmailValid) ? "pr-11" : ""}
          `}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--btn-radius-sm)] text-[20px] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:text-[var(--color-accent)] cursor-pointer"
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <PiEyeSlash /> : <PiEye />}
          </button>
        )}

        {isEmail && isEmailValid && (
          <span
            className="pointer-events-none absolute right-4 top-1/2 flex -translate-y-1/2 items-center text-[19px] text-emerald-500 transition-opacity"
            title="Valid email format"
            aria-label="Valid email format"
          >
            <PiCheckCircle />
          </span>
        )}
      </div>

      {isPassword && capsLockActive && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-500 dark:text-amber-400">
          <PiWarning className="text-sm shrink-0" />
          <span>Caps Lock is ON</span>
        </div>
      )}

      {hasError && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--text-error)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}