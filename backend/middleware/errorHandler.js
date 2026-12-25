const { captureException } = require("../config/sentry");

/**
 * Centralized Express Error Handling Middleware.
 */
const PUBLIC_SERVER_ERROR_MESSAGE =
  "Service is temporarily unavailable. Please try again shortly.";

const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || (err.status ? err.status : 500);
  const code = err.code || "INTERNAL_ERROR";
  const isServerError = statusCode >= 500;
  const message = isServerError
    ? PUBLIC_SERVER_ERROR_MESSAGE
    : err.message || "Request failed";

  if (isServerError && process.env.NODE_ENV !== "test") {
    const sanitizedMethod = String(req.method || "").replace(/\n|\r/g, "").slice(0, 10);
    const route = typeof req.route?.path === "string" ? req.route.path : "unmatched";
    const meta = {
      method: sanitizedMethod,
      route,
      statusCode,
      errorType: err.name || "Error",
    };
    if (req.requestId) {
      meta.requestId = req.requestId;
    }
    if (err.code) {
      meta.code = err.code;
    }
    console.error("request_failed", meta);
    captureException(err, {
      requestId: req.requestId || null,
      route,
      statusCode,
      code: err.code || "INTERNAL_ERROR",
    });
  }

  res.status(statusCode).json({
    error: message,
    ...(code ? { code } : {}),
    ...(req.requestId ? { requestId: req.requestId } : {}),
  });
};

module.exports = errorHandler;
