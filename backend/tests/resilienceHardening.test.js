process.env.NODE_ENV = "test";

const errorHandler = require("../middleware/errorHandler");
const requestContextMiddleware = require("../middleware/requestContextMiddleware");
const connectDB = require("../config/db");

describe("Production Resilience & Observability", () => {
  test("errorHandler masks internal 500 error details while preserving requestId and 4xx client messages", () => {
    const res500 = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    errorHandler(
      Object.assign(new Error("MongoServerSelectionError: ECONNREFUSED 10.0.0.12:27017"), {
        statusCode: 503,
        code: "DB_DOWN",
      }),
      { requestId: "req-abc-1234", method: "GET" },
      res500,
      jest.fn(),
    );

    expect(res500.status).toHaveBeenCalledWith(503);
    expect(res500.json).toHaveBeenCalledWith({
      error: "Service is temporarily unavailable. Please try again shortly.",
      code: "DB_DOWN",
      requestId: "req-abc-1234",
    });

    const res400 = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    errorHandler(
      Object.assign(new Error("Phone number is required"), {
        statusCode: 400,
        code: "VALIDATION_ERROR",
      }),
      { requestId: "req-abc-5678", method: "POST" },
      res400,
      jest.fn(),
    );

    expect(res400.status).toHaveBeenCalledWith(400);
    expect(res400.json).toHaveBeenCalledWith({
      error: "Phone number is required",
      code: "VALIDATION_ERROR",
      requestId: "req-abc-5678",
    });
  });

  test("requestContextMiddleware reuses valid incoming X-Request-ID and generates UUID otherwise", () => {
    const setHeaderMock = jest.fn();
    const onMock = jest.fn();
    const nextMock = jest.fn();

    const validReq = { headers: { "x-request-id": "trace_valid_1234" } };
    requestContextMiddleware(validReq, { setHeader: setHeaderMock, on: onMock }, nextMock);
    expect(validReq.requestId).toBe("trace_valid_1234");
    expect(setHeaderMock).toHaveBeenCalledWith("X-Request-ID", "trace_valid_1234");
    expect(nextMock).toHaveBeenCalledTimes(1);

    const invalidReq = { headers: { "x-request-id": "bad\nheader" } };
    requestContextMiddleware(invalidReq, { setHeader: setHeaderMock, on: onMock }, nextMock);
    expect(invalidReq.requestId).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test("connectDB retries transient startup failures before succeeding", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {});

    let calls = 0;
    const fakeMongoose = {
      connection: { host: "mongo-cluster.internal", on: jest.fn() },
      connect: jest.fn(async () => {
        calls += 1;
        if (calls < 3) {
          throw new Error("Transient connect error");
        }
      }),
    };

    try {
      await connectDB({
        uri: "mongodb://localhost/test",
        maxRetries: 4,
        initialDelayMs: 10,
        mongooseInstance: fakeMongoose,
        sleepFn: async () => {},
      });

      expect(calls).toBe(3);
      expect(warnSpy).toHaveBeenCalledTimes(2);
    } finally {
      warnSpy.mockRestore();
      infoSpy.mockRestore();
    }
  });

  test("connectDB applies explicit MongoDB connection pool and timeout defaults", async () => {
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {});
    const connectMock = jest.fn(async () => {});
    const fakeMongoose = {
      connection: { host: "mongo-pool.internal", on: jest.fn() },
      connect: connectMock,
    };

    try {
      await connectDB({
        uri: "mongodb://localhost/test",
        mongooseInstance: fakeMongoose,
      });

      expect(connectMock).toHaveBeenCalledWith(
        "mongodb://localhost/test",
        expect.objectContaining({
          maxPoolSize: 25,
          minPoolSize: 5,
          maxIdleTimeMS: 30000,
          serverSelectionTimeoutMS: 5000,
          socketTimeoutMS: 45000,
        }),
      );

      expect(
        connectDB.getMongoPoolOptions({
          MONGODB_MAX_POOL_SIZE: "10",
          MONGODB_MIN_POOL_SIZE: "20",
        }),
      ).toMatchObject({
        maxPoolSize: 10,
        minPoolSize: 10,
      });
    } finally {
      infoSpy.mockRestore();
    }
  });
});
