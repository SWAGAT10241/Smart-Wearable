import { useState } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5];

/**
 * Accessible 6-digit segmented OTP / TOTP input.
 * Uses a single native `<input autoComplete="one-time-code">` over 6 visual cells so
 * iOS/Android autofill, paste ("123 456"), backspace, and screen readers all work
 * without caret-jump glitches or narrow-viewport compression.
 */
export default function OtpCodeInput({
  id,
  value = "",
  onChange,
  ariaLabel,
  invalid = false,
  shakeKey = 0,
  disabled = false,
  tone = "primary",
}) {
  const [focused, setFocused] = useState(false);
  const cleanValue = String(value || "").replace(/\D/g, "").slice(0, 6);
  const activeIndex = Math.min(cleanValue.length, 5);

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
    onChange(digits);
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData?.getData("text") || "";
    const digits = pasted.replace(/\D/g, "").slice(0, 6);
    if (digits) {
      e.preventDefault();
      onChange(digits);
    }
  };

  const focusRingColor =
    tone === "danger"
      ? "border-(--border-error) ring-2 ring-(--border-error)/25"
      : "border-(--action-primary) ring-2 ring-(--action-primary)/25";

  return (
    <div className="relative w-full max-w-[18rem]">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={cleanValue}
        disabled={disabled}
        onChange={handleChange}
        onPaste={handlePaste}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        className="peer absolute inset-0 z-10 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
      />

      <div
        key={shakeKey}
        aria-hidden="true"
        className={`grid grid-cols-6 gap-2 ${
          shakeKey > 0 ? "animate-otp-shake motion-reduce:animate-none" : ""
        }`}
      >
        {DIGITS.map((index) => {
          const digit = cleanValue[index] || "";
          const isCurrent = focused && index === activeIndex;
          const showCaret = isCurrent && !digit;
          const borderClass = invalid
            ? "border-(--border-error)"
            : isCurrent
              ? focusRingColor
              : digit
                ? "border-(--border-strong)"
                : "border-(--border-default)";

          return (
            <div
              key={index}
              className={`flex h-11 min-w-0 items-center justify-center rounded-(--input-radius) border bg-(--surface-card) font-mono text-base font-bold tabular-nums text-(--text-primary) transition-[border-color,box-shadow,background-color] duration-150 ${borderClass} ${
                disabled ? "opacity-60" : ""
              }`}
            >
              {digit ? (
                <span className="animate-otp-pop motion-reduce:animate-none">
                  {digit}
                </span>
              ) : showCaret ? (
                <span className="h-5 w-0.5 rounded-full bg-(--action-primary)" />
              ) : (
                <span className="text-(--text-muted)/50">·</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
