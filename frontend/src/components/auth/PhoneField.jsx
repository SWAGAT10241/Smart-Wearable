import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

export default function PhoneField({
  label,
  name,
  value,
  onChange,
  error = "",
  placeholder = "Enter phone number",
  defaultCountry = "IN",
  required = false,
  autoComplete = "tel",
}) {
  const hasError = Boolean(error);
  const errorId = hasError && name ? `${name}-error` : undefined;

  return (
    <div className="flex w-full flex-col gap-[var(--space-2)]">
      {label && (
        <label
          htmlFor={name}
          className="text-[var(--font-size-sm-alt)] font-medium text-[var(--color-text)]"
        >
          {label}
        </label>
      )}

      <div
        className={`tg-phone-field ${hasError ? "rounded-[var(--input-radius)] ring-1 ring-[var(--border-error)]" : ""}`}
      >
        <PhoneInput
          id={name}
          international
          withCountryCallingCode
          defaultCountry={defaultCountry}
          countryCallingCodeEditable={false}
          value={value || undefined}
          onChange={(phone) =>
            onChange({
              target: {
                name,
                value: phone || "",
              },
            })
          }
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={hasError ? "true" : undefined}
          aria-describedby={errorId}
        />
      </div>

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