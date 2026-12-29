const AppError = require("../utils/appError");

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const AUTOMATED_UA_PATTERN =
  /(headlesschrome|puppeteer|playwright|phantomjs|selenium|webdriver|scrapy|curl\/|wget\/|python-requests|go-http-client)/i;

function extractChallengeToken(req) {
  const headerToken = req.headers?.["x-turnstile-token"];
  const bodyToken = req.body?.captchaToken || req.body?.["cf-turnstile-response"];
  const raw = headerToken || bodyToken || "";
  return typeof raw === "string" ? raw.trim() : "";
}

async function verifyTurnstileToken({
  token,
  secretKey,
  remoteIp,
  fetchFn = globalThis.fetch,
  timeoutMs = 5000,
}) {
  if (typeof fetchFn !== "function") {
    throw new Error("Fetch API unavailable for Turnstile siteverify");
  }
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  timer?.unref?.();

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const response = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      ...(controller ? { signal: controller.signal } : {}),
    });

    if (!response.ok) {
      return { success: false, errorCodes: [`http_${response.status}`] };
    }
    const payload = await response.json();
    return {
      success: Boolean(payload?.success),
      errorCodes: Array.isArray(payload?.["error-codes"]) ? payload["error-codes"] : [],
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Multi-signal bot detection middleware for public auth/intake routes.
 * 1. Rejects populated honeypot traps (`website` / `_hp`).
 * 2. Flags known headless/scraper User-Agents outside test environments.
 * 3. Enforces Cloudflare Turnstile verification when `secretKey` is configured.
 */
function createBotProtectionMiddleware({
  secretKey = process.env.TURNSTILE_SECRET_KEY || "",
  honeypotFields = ["website", "_hp"],
  blockAutomatedAgents = true,
  skipInTest = true,
  verifyFn = verifyTurnstileToken,
  fetchFn = globalThis.fetch,
} = {}) {
  return async function botProtectionMiddleware(req, _res, next) {
    if (skipInTest && process.env.NODE_ENV === "test") {
      return next();
    }

    for (const field of honeypotFields) {
      const trapValue = req.body?.[field];
      if (trapValue !== undefined && trapValue !== null && String(trapValue).trim() !== "") {
        return next(new AppError("Automated submission rejected", 400, "BOT_CHALLENGE_FAILED"));
      }
    }

    if (blockAutomatedAgents) {
      const ua = String(req.headers?.["user-agent"] || "").trim();
      if (!ua || AUTOMATED_UA_PATTERN.test(ua)) {
        return next(new AppError("Suspicious client signature rejected", 403, "BOT_DETECTED"));
      }
    }

    const activeSecret = typeof secretKey === "function" ? secretKey() : secretKey;
    if (activeSecret) {
      const token = extractChallengeToken(req);
      if (!token) {
        return next(new AppError("Bot verification challenge required", 403, "BOT_CHALLENGE_REQUIRED"));
      }
      try {
        const result = await verifyFn({
          token,
          secretKey: activeSecret,
          remoteIp: req.ip,
          fetchFn,
        });
        if (!result?.success) {
          return next(new AppError("Bot verification challenge failed", 403, "BOT_CHALLENGE_FAILED"));
        }
      } catch {
        return next(
          new AppError(
            "Bot verification service temporarily unavailable",
            503,
            "BOT_VERIFIER_UNAVAILABLE",
          ),
        );
      }
    }

    return next();
  };
}

const authBotGuard = createBotProtectionMiddleware();

module.exports = {
  AUTOMATED_UA_PATTERN,
  extractChallengeToken,
  verifyTurnstileToken,
  createBotProtectionMiddleware,
  authBotGuard,
};
