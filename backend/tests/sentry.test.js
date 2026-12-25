const {
  initSentry,
  captureException,
  isSentryEnabled,
  scrubSentryEvent,
  resetSentryForTest,
} = require("../config/sentry");

describe("config/sentry", () => {
  beforeEach(() => {
    resetSentryForTest();
  });

  test("stays disabled when SENTRY_DSN is empty", () => {
    expect(initSentry({ dsn: "" })).toBe(false);
    expect(isSentryEnabled()).toBe(false);
    expect(captureException(new Error("boom"))).toBe(false);
  });

  test("initializes with sendDefaultPii=false and captures exceptions when enabled", () => {
    const fakeSdk = {
      init: jest.fn(),
      captureException: jest.fn(),
    };

    expect(
      initSentry({
        dsn: "https://public@sentry.example/1",
        env: "production",
        sdk: fakeSdk,
      }),
    ).toBe(true);
    expect(fakeSdk.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://public@sentry.example/1",
        environment: "production",
        sendDefaultPii: false,
      }),
    );

    const err = new Error("DB failure");
    expect(captureException(err, { requestId: "req-1" })).toBe(true);
    expect(fakeSdk.captureException).toHaveBeenCalledWith(err, {
      extra: { requestId: "req-1" },
    });
  });

  test("scrubs sensitive headers, body, query strings, and user PII from events", () => {
    const scrubbed = scrubSentryEvent({
      user: { email: "secret@example.com" },
      request: {
        data: { password: "pw" },
        query_string: "token=abc",
        headers: {
          authorization: "Bearer jwt",
          "x-device-signature": "sig",
          "content-type": "application/json",
        },
      },
    });

    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.request.data).toBeUndefined();
    expect(scrubbed.request.query_string).toBeUndefined();
    expect(scrubbed.request.headers).toEqual({
      "content-type": "application/json",
    });
  });
});
