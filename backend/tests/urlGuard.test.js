const {
  isPrivateIp,
  validateOutboundUrl,
  assertSafeOutboundUrl,
} = require("../utils/urlGuard");

describe("urlGuard (SSRF & outbound URL protection)", () => {
  test("classifies private, loopback, link-local, metadata, and IPv4-mapped IPv6 addresses", () => {
    expect(isPrivateIp("127.0.0.1")).toBe(true);
    expect(isPrivateIp("10.0.0.5")).toBe(true);
    expect(isPrivateIp("172.16.0.1")).toBe(true);
    expect(isPrivateIp("192.168.1.10")).toBe(true);
    expect(isPrivateIp("169.254.169.254")).toBe(true);
    expect(isPrivateIp("100.64.0.1")).toBe(true);
    expect(isPrivateIp("0.0.0.0")).toBe(true);
    expect(isPrivateIp("224.0.0.1")).toBe(true);
    expect(isPrivateIp("::1")).toBe(true);
    expect(isPrivateIp("fc00::1")).toBe(true);
    expect(isPrivateIp("fe80::1")).toBe(true);
    expect(isPrivateIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateIp("::ffff:169.254.169.254")).toBe(true);
    expect(isPrivateIp("::ffff:7f00:1")).toBe(true);

    expect(isPrivateIp("93.184.216.34")).toBe(false);
    expect(isPrivateIp("1.1.1.1")).toBe(false);
    expect(isPrivateIp("2606:2800:220:1:248:1893:25c8:1946")).toBe(false);
  });

  test("blocks non-HTTPS schemes, credentials, internal hosts, and obfuscated IPs", () => {
    expect(() => validateOutboundUrl("http://example.com/hook")).toThrow(
      "Disallowed URL protocol",
    );
    expect(() => validateOutboundUrl("file:///etc/passwd")).toThrow(
      "Disallowed URL protocol",
    );
    expect(() => validateOutboundUrl("https://user:pass@example.com/hook")).toThrow(
      "embedded credentials",
    );
    expect(() => validateOutboundUrl("https://localhost:3000/admin")).toThrow(
      "blocked local or internal host",
    );
    expect(() => validateOutboundUrl("https://search.internal/_bulk")).toThrow(
      "blocked local or internal host",
    );
    expect(() => validateOutboundUrl("https://metadata.google.internal/computeMetadata")).toThrow(
      "blocked local or internal host",
    );
    expect(() => validateOutboundUrl("https://2130706433/secret")).toThrow(
      "private or metadata IP",
    );
    expect(() => validateOutboundUrl("https://169.254.169.254/latest/meta-data")).toThrow(
      "private or metadata IP",
    );
    expect(() => validateOutboundUrl("https://[::ffff:127.0.0.1]/admin")).toThrow(
      "private or metadata IP",
    );
  });

  test("accepts valid HTTPS URLs and enforces optional host allowlists", () => {
    const parsed = validateOutboundUrl("https://hooks.example.com/events", {
      allowedHosts: ["*.example.com"],
    });
    expect(parsed.hostname).toBe("hooks.example.com");

    expect(() =>
      validateOutboundUrl("https://evil.org/events", { allowedHosts: ["*.example.com"] }),
    ).toThrow("not in the allowlist");

    const httpUrl = validateOutboundUrl("http://example.com/ok", { requireHttps: false });
    expect(httpUrl.protocol).toBe("http:");
  });

  test("assertSafeOutboundUrl rejects DNS records that resolve to private or metadata IPs", async () => {
    const unsafeLookup = jest.fn(async () => [{ address: "10.0.0.8", family: 4 }]);
    await expect(
      assertSafeOutboundUrl("https://rebind.example.com/hook", { lookupFn: unsafeLookup }),
    ).rejects.toThrow("resolves to a private or metadata IP");

    const safeLookup = jest.fn(async () => [{ address: "93.184.216.34", family: 4 }]);
    const ok = await assertSafeOutboundUrl("https://example.com/hook", {
      lookupFn: safeLookup,
    });
    expect(ok.hostname).toBe("example.com");

    const failingLookup = jest.fn(async () => {
      throw new Error("ENOTFOUND");
    });
    await expect(
      assertSafeOutboundUrl("https://missing.example.com", { lookupFn: failingLookup }),
    ).rejects.toThrow("could not be resolved");
  });
});
