const {
  getPostgresPoolOptions,
  createPostgresManager,
} = require("../config/postgres");

describe("postgres config manager", () => {
  test("returns unconfigured when POSTGRES_URI is empty", async () => {
    const manager = createPostgresManager({ env: { POSTGRES_URI: "" } });
    expect(getPostgresPoolOptions({ POSTGRES_URI: "" })).toBeNull();
    expect(manager.isConfigured()).toBe(false);
    expect(await manager.healthCheck()).toEqual({ status: "unconfigured" });
    await expect(manager.query("SELECT 1")).rejects.toThrow("PostgreSQL is not configured");
  });

  test("builds bounded pool options and runs health check via injected pool factory", async () => {
    const fakePool = {
      query: jest.fn(async () => ({ rows: [{ ok: 1 }] })),
      end: jest.fn(async () => {}),
    };
    const poolFactory = jest.fn(() => fakePool);

    const env = {
      POSTGRES_URI: "postgres://swaas:secret@db.internal:5432/swaas",
      POSTGRES_MAX_POOL_SIZE: "20",
      POSTGRES_SSL: "true",
    };

    const manager = createPostgresManager({ env, poolFactory });
    expect(manager.isConfigured()).toBe(true);
    expect(await manager.healthCheck()).toEqual({ status: "available" });
    expect(poolFactory).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionString: env.POSTGRES_URI,
        max: 20,
        ssl: { rejectUnauthorized: true },
      }),
    );

    await manager.query("SELECT * FROM users WHERE id = $1", ["u-1"]);
    expect(fakePool.query).toHaveBeenCalledWith("SELECT * FROM users WHERE id = $1", ["u-1"]);

    await manager.close();
    expect(fakePool.end).toHaveBeenCalledTimes(1);
  });

  test("reports unavailable on healthCheck errors without throwing", async () => {
    const fakePool = {
      query: jest.fn(async () => {
        const err = new Error("connection refused");
        err.name = "ConnectionError";
        throw err;
      }),
      end: jest.fn(async () => {}),
    };
    const manager = createPostgresManager({
      env: { POSTGRES_URI: "postgres://swaas:secret@db.internal:5432/swaas" },
      poolFactory: () => fakePool,
    });

    expect(await manager.healthCheck()).toEqual({
      status: "unavailable",
      errorType: "ConnectionError",
    });
    await manager.close();
  });
});
