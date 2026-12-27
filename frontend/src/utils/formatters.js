/**
 * Formatting utilities for timestamps, durations, and sensor readings.
 */

/**
 * Format milliseconds into HH:MM:SS string.
 *
 * @param {number} milliseconds
 * @returns {string|null}
 */
export function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return null;

  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(seconds).padStart(2, "0"),
  ].join(":");
}

/**
 * Extract or normalize Date object from reading payload.
 *
 * @param {object} reading
 * @param {Date|string} [fallback]
 * @returns {Date|null}
 */
export function getReadingTimestamp(reading, fallback) {
  const timestamp =
    reading?.timestamp ||
    reading?.createdAt ||
    reading?.recordedAt ||
    reading?._receivedAt ||
    fallback;

  if (!timestamp) return null;

  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Format timestamp into relative "Just now" or "X min ago" string.
 *
 * @param {Date|string|object} timestamp
 * @returns {string}
 */
export function formatUpdatedText(timestamp) {
  const date =
    timestamp instanceof Date ? timestamp : getReadingTimestamp(timestamp);

  if (!date) return "Waiting for data";

  const seconds = Math.floor(Math.max(0, Date.now() - date.getTime()) / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 10) return "Just now";
  if (seconds < 60) return `${seconds} sec ago`;
  if (minutes === 1) return "1 min ago";
  if (minutes < 60) return `${minutes} min ago`;
  if (hours === 1) return "1 hour ago";

  return `${hours} hours ago`;
}

/**
 * Format numeric values with fallback and precision.
 *
 * @param {number|null|undefined} value
 * @param {number} [decimals=1]
 * @param {string} [fallback="--"]
 * @returns {string}
 */
export function formatReadingValue(value, decimals = 1, fallback = "--") {
  if (value == null || !Number.isFinite(Number(value))) {
    return fallback;
  }
  const num = Number(value);
  return Number.isInteger(num) ? String(num) : num.toFixed(decimals);
}

/**
 * Resolve the user's preferred BCP-47 locale safely in browser or test runtimes.
 */
function resolveLocale(locale) {
  if (typeof locale === "string" && locale.trim()) {
    return locale.trim();
  }
  if (typeof navigator !== "undefined" && typeof navigator.language === "string") {
    return navigator.language;
  }
  return "en-US";
}

/**
 * Format a date/timestamp using the user's country/locale conventions.
 *
 * @param {Date|string|number|null|undefined} value
 * @param {object} [options]
 * @param {string} [options.locale]
 * @param {Intl.DateTimeFormatOptions} [options.formatOptions]
 * @param {string} [options.fallback="--"]
 * @returns {string}
 */
export function formatLocaleDate(
  value,
  {
    locale,
    formatOptions = { dateStyle: "medium", timeStyle: "short" },
    fallback = "--",
  } = {},
) {
  if (value == null || value === "") return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  try {
    return new Intl.DateTimeFormat(resolveLocale(locale), formatOptions).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", formatOptions).format(date);
  }
}

/**
 * Format monetary amounts using locale-aware currency symbols and grouping.
 *
 * @param {number|string|null|undefined} amount
 * @param {string} [currency="USD"]
 * @param {string} [locale]
 * @param {string} [fallback="--"]
 * @returns {string}
 */
export function formatLocaleCurrency(amount, currency = "USD", locale, fallback = "--") {
  if (amount == null || amount === "" || !Number.isFinite(Number(amount))) {
    return fallback;
  }
  const numericAmount = Number(amount);
  const safeCurrency =
    typeof currency === "string" && /^[A-Za-z]{3}$/.test(currency.trim())
      ? currency.trim().toUpperCase()
      : "USD";

  try {
    return new Intl.NumberFormat(resolveLocale(locale), {
      style: "currency",
      currency: safeCurrency,
    }).format(numericAmount);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(numericAmount);
  }
}
