const crypto = require("crypto");

const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

function resolveRequestId(headerValue) {
  if (typeof headerValue === "string") {
    const trimmed = headerValue.trim();
    if (SAFE_REQUEST_ID_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return crypto.randomUUID();
}

/**
 * Assigns a safe correlation X-Request-ID per request and emits structured
 * redacted completion logs for failed or slow requests in production/dev.
 */
function requestContextMiddleware(req, res, next) {
  const requestId = resolveRequestId(req.headers?.["x-request-id"]);
  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  const startedAt = Date.now();
  res.on("finish", () => {
    if (process.env.NODE_ENV === "test") return;
    if (req.path === "/livez") return;

    const durationMs = Date.now() - startedAt;
    const statusCode = res.statusCode;

    if (statusCode >= 500 || durationMs >= 2000) {
      const sanitizedMethod = String(req.method || "")
        .replace(/[\r\n]/g, "")
        .slice(0, 10);
      const route =
        typeof req.route?.path === "string"
          ? `${req.baseUrl || ""}${req.route.path}`
          : statusCode === 404
            ? "not_found"
            : "unmatched";

      const logFn = statusCode >= 500 ? console.error : console.warn;
      logFn("http_request_alert", {
        requestId,
        method: sanitizedMethod,
        route,
        statusCode,
        durationMs,
      });
    }
  });

  next();
}

module.exports = requestContextMiddleware;
module.exports.resolveRequestId = resolveRequestId;
