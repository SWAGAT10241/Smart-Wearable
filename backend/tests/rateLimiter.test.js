const { customerKeyGenerator } = require("../middleware/rateLimiter");

describe("rateLimiter customerKeyGenerator", () => {
  test("keys authenticated requests by req.userId", () => {
    expect(customerKeyGenerator({ userId: "abc123", ip: "1.2.3.4" })).toBe("user:abc123");
  });

  test("falls back to req.user._id or req.user.id when req.userId is unset", () => {
    expect(customerKeyGenerator({ user: { _id: "obj-456" }, ip: "1.2.3.4" })).toBe("user:obj-456");
    expect(customerKeyGenerator({ user: { id: "id-789" }, ip: "1.2.3.4" })).toBe("user:id-789");
  });

  test("falls back to IPv6-safe IP key when unauthenticated", () => {
    expect(customerKeyGenerator({ ip: "127.0.0.1" })).toBe("ip:127.0.0.1");
    expect(customerKeyGenerator({})).toBe("ip:0.0.0.0");
  });
});
