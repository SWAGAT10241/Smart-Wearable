process.env.NODE_ENV = "test";

const { createBotProtectionMiddleware } = require("../middleware/botProtection");

function runMiddleware(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (err) => resolve(err || null));
  });
}

describe("botProtection middleware", () => {
  test("rejects populated honeypot traps and automated headless user-agents", async () => {
    const middleware = createBotProtectionMiddleware({
      secretKey: "",
      skipInTest: false,
    });

    const honeypotErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0" },
      body: { email: "u@test.com", website: "https://spam.invalid" },
    });
    expect(honeypotErr).toMatchObject({ statusCode: 400, code: "BOT_CHALLENGE_FAILED" });

    const headlessErr = await runMiddleware(middleware, {
      headers: { "user-agent": "HeadlessChrome/121.0" },
      body: { email: "u@test.com" },
    });
    expect(headlessErr).toMatchObject({ statusCode: 403, code: "BOT_DETECTED" });

    const cleanBrowserErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X)" },
      body: { email: "u@test.com" },
    });
    expect(cleanBrowserErr).toBeNull();
  });

  test("enforces Cloudflare Turnstile siteverify fail-closed when secretKey is configured", async () => {
    const verifyFn = jest
      .fn()
      .mockResolvedValueOnce({ success: true, errorCodes: [] })
      .mockResolvedValueOnce({ success: false, errorCodes: ["invalid-input-response"] })
      .mockRejectedValueOnce(new Error("Turnstile unreachable"));

    const middleware = createBotProtectionMiddleware({
      secretKey: "turnstile-secret-test",
      skipInTest: false,
      verifyFn,
    });

    const missingErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0" },
      body: {},
    });
    expect(missingErr).toMatchObject({ statusCode: 403, code: "BOT_CHALLENGE_REQUIRED" });

    const validErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0", "x-turnstile-token": "valid-token" },
      body: {},
      ip: "203.0.113.10",
    });
    expect(validErr).toBeNull();

    const invalidErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0" },
      body: { captchaToken: "bad-token" },
    });
    expect(invalidErr).toMatchObject({ statusCode: 403, code: "BOT_CHALLENGE_FAILED" });

    const outageErr = await runMiddleware(middleware, {
      headers: { "user-agent": "Mozilla/5.0" },
      body: { "cf-turnstile-response": "tok" },
    });
    expect(outageErr).toMatchObject({ statusCode: 503, code: "BOT_VERIFIER_UNAVAILABLE" });
  });
});
