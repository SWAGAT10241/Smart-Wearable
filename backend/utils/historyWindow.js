const AppError = require("./appError");

const MAX_HISTORY_DAYS = 7;
const MAX_HISTORY_HOURS = MAX_HISTORY_DAYS * 24;
const MAX_HISTORY_MS = MAX_HISTORY_HOURS * 60 * 60 * 1000;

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
    const since = new Date(from);
    if (Number.isNaN(since.getTime())) {
      throw new AppError("Invalid 'from' timestamp", 400, "VALIDATION_ERROR");
    }

    const until = to !== undefined && to !== "" ? new Date(to) : new Date();
    if (Number.isNaN(until.getTime())) {
      throw new AppError("Invalid 'to' timestamp", 400, "VALIDATION_ERROR");
    }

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
  parseHistoryWindow,
};
