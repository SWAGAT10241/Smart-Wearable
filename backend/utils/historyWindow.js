const AppError = require("./appError");

const MAX_HISTORY_DAYS = 7;
const MAX_HISTORY_HOURS = MAX_HISTORY_DAYS * 24;
const MAX_HISTORY_MS = MAX_HISTORY_HOURS * 60 * 60 * 1000;

const ISO_TIMESTAMP_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[Tt](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?([Zz]|[+-]\d{2}:\d{2})?)?$/;

/**
 * Strictly parse an ISO 8601 date/timestamp string without silent calendar rollover
 * (e.g. rejecting impossible dates like 2026-02-30 while preserving leap years and offsets).
 *
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {Date}
 */
function parseStrictIsoDate(value, fieldName) {
  if (typeof value !== "string") {
    throw new AppError(`Invalid '${fieldName}' timestamp`, 400, "VALIDATION_ERROR");
  }

  const trimmed = value.trim();
  const match = ISO_TIMESTAMP_RE.exec(trimmed);
  if (!match) {
    throw new AppError(`Invalid '${fieldName}' timestamp`, 400, "VALIDATION_ERROR");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new AppError(`Invalid '${fieldName}' calendar date`, 400, "VALIDATION_ERROR");
  }

  // Verify calendar date does not roll over (e.g. Feb 30 -> Mar 2)
  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    throw new AppError(`Invalid '${fieldName}' calendar date`, 400, "VALIDATION_ERROR");
  }

  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = match[6] !== undefined ? Number(match[6]) : 0;
    if (hour > 23 || minute > 59 || second > 59) {
      throw new AppError(`Invalid '${fieldName}' time`, 400, "VALIDATION_ERROR");
    }

    const tz = match[8];
    if (tz && tz.toUpperCase() !== "Z") {
      const tzHour = Number(tz.slice(1, 3));
      const tzMin = Number(tz.slice(4, 6));
      if (tzHour > 23 || tzMin > 59) {
        throw new AppError(`Invalid '${fieldName}' timezone offset`, 400, "VALIDATION_ERROR");
      }
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid '${fieldName}' timestamp`, 400, "VALIDATION_ERROR");
  }

  return parsed;
}

/**
 * Parse and validate a bounded telemetry history query window.
 * Supports either relative `hours` or explicit ISO `from`/`to` dates,
 * strictly bounded to a 7-day rolling maximum.
 *
 * @param {object} params
 * @param {number|string} [params.hours]
 * @param {string} [params.from]
 * @param {string} [params.to]
 * @param {number} [defaultHours=24]
 * @returns {{ since: Date, until: Date, rangeHours: number }}
 */
function parseHistoryWindow({ hours, from, to } = {}, defaultHours = 24) {
  if (from !== undefined && from !== "") {
    const since = parseStrictIsoDate(from, "from");
    const until =
      to !== undefined && to !== "" ? parseStrictIsoDate(to, "to") : new Date();

    const spanMs = until.getTime() - since.getTime();
    if (spanMs <= 0) {
      throw new AppError("'from' must be strictly earlier than 'to'", 400, "VALIDATION_ERROR");
    }

    if (spanMs > MAX_HISTORY_MS) {
      throw new AppError(
        `History window cannot exceed ${MAX_HISTORY_DAYS} days (${MAX_HISTORY_HOURS} hours)`,
        400,
        "VALIDATION_ERROR",
      );
    }

    return {
      since,
      until,
      rangeHours: Number((spanMs / (60 * 60 * 1000)).toFixed(2)),
    };
  }

  if (to !== undefined && to !== "") {
    throw new AppError("'from' is required when 'to' is specified", 400, "VALIDATION_ERROR");
  }

  const effectiveHours = hours !== undefined && hours !== "" ? hours : defaultHours;
  const hoursNum = Number(effectiveHours);

  if (!Number.isFinite(hoursNum) || hoursNum <= 0) {
    throw new AppError("hours must be a positive number", 400, "VALIDATION_ERROR");
  }

  if (hoursNum > MAX_HISTORY_HOURS) {
    throw new AppError(
      `hours cannot exceed ${MAX_HISTORY_HOURS} (${MAX_HISTORY_DAYS} days)`,
      400,
      "VALIDATION_ERROR",
    );
  }

  const until = new Date();
  const since = new Date(until.getTime() - hoursNum * 60 * 60 * 1000);

  return {
    since,
    until,
    rangeHours: hoursNum,
  };
}

module.exports = {
  MAX_HISTORY_DAYS,
  MAX_HISTORY_HOURS,
  MAX_HISTORY_MS,
  parseStrictIsoDate,
  parseHistoryWindow,
};
