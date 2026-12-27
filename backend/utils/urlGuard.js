const dns = require("dns");
const net = require("net");
const AppError = require("./appError");

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata.goog",
]);

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".arpa"];

function ipv4ToInt(ip) {
  const parts = ip.split(".").map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function isPrivateIpv4(ip) {
  const num = ipv4ToInt(ip);
  if (num === null) return true;

  const first = (num >>> 24) & 0xff;
  const second = (num >>> 16) & 0xff;

  if (first === 0) return true; // 0.0.0.0/8 (this network / unspecified)
  if (first === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (first === 100 && second >= 64 && second <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (first === 127) return true; // 127.0.0.0/8 (loopback)
  if (first === 169 && second === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (first === 192 && second === 0) return true; // 192.0.0.0/24 & 192.0.2.0/24
  if (first === 192 && second === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (first === 198 && (second === 18 || second === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (first >= 224) return true; // multicast & reserved (224.0.0.0/4, 240.0.0.0/4)

  return false;
}

function extractMappedIpv4(normalizedIp) {
  const dottedMatch = normalizedIp.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (dottedMatch) return dottedMatch[1];

  const hexMatch = normalizedIp.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (hexMatch) {
    const high = Number.parseInt(hexMatch[1], 16);
    const low = Number.parseInt(hexMatch[2], 16);
    return `${(high >>> 8) & 0xff}.${high & 0xff}.${(low >>> 8) & 0xff}.${low & 0xff}`;
  }

  return null;
}

function isPrivateIp(rawIp) {
  if (typeof rawIp !== "string" || !rawIp.trim()) return true;
  const ip = rawIp.trim().replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  const version = net.isIP(ip);
  if (version === 4) {
    return isPrivateIpv4(ip);
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1" || ip === "0:0:0:0:0:0:0:0" || ip === "0:0:0:0:0:0:0:1") {
      return true;
    }
    const mappedIpv4 = extractMappedIpv4(ip);
    if (mappedIpv4) {
      return isPrivateIpv4(mappedIpv4);
    }
    // Check expanded hex form for 0:0:0:0:0:ffff:xxxx:xxxx
    const longMapped = ip.match(/^(?:0+:){5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (longMapped) {
      const high = Number.parseInt(longMapped[1], 16);
      const low = Number.parseInt(longMapped[2], 16);
      return isPrivateIpv4(
        `${(high >>> 8) & 0xff}.${high & 0xff}.${(low >>> 8) & 0xff}.${low & 0xff}`,
      );
    }
    // fc00::/7 (unique local), fe80::/10 (link-local), ff00::/8 (multicast), fec0::/10 (deprecated site-local)
    const firstHextet = Number.parseInt(ip.split(":")[0] || "0", 16);
    if (!Number.isFinite(firstHextet)) return true;
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xffc0) === 0xfec0) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    return false;
  }
  return true;
}

function isHostAllowed(hostname, allowedHosts) {
  if (!Array.isArray(allowedHosts) || allowedHosts.length === 0) {
    return true;
  }
  return allowedHosts.some((entry) => {
    const rule = String(entry || "").trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith("*.")) {
      const suffix = rule.slice(1); // includes leading dot
      return hostname.endsWith(suffix) && hostname.length > suffix.length;
    }
    return hostname === rule;
  });
}

function isBlockedHostname(hostname) {
  if (BLOCKED_HOSTNAMES.has(hostname)) return true;
  if (BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
  // Block non-dotted integer / hex IPv4 aliases such as 2130706433 or 0x7f000001
  if (/^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(hostname)) return true;
  return false;
}

function ssrfError(message) {
  return new AppError(message, 400, "UNSAFE_OUTBOUND_URL");
}

/**
 * Synchronously validates an outbound URL against common SSRF vectors:
 * non-HTTP(S) schemes, embedded credentials, localhost/internal hosts,
 * obfuscated numeric IP aliases, private/metadata IPs, and optional host allowlists.
 *
 * @param {string} rawUrl
 * @param {object} [options]
 * @param {boolean} [options.requireHttps=true]
 * @param {string[]} [options.allowedHosts=[]]
 * @returns {URL}
 */
function validateOutboundUrl(rawUrl, { requireHttps = true, allowedHosts = [] } = {}) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw ssrfError("Outbound URL is required");
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw ssrfError("Invalid outbound URL");
  }

  const allowedProtocols = requireHttps ? new Set(["https:"]) : new Set(["http:", "https:"]);
  if (!allowedProtocols.has(parsed.protocol)) {
    throw ssrfError(`Disallowed URL protocol: ${parsed.protocol}`);
  }

  if (parsed.username || parsed.password) {
    throw ssrfError("Outbound URLs must not contain embedded credentials");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!hostname) {
    throw ssrfError("Outbound URL hostname is required");
  }

  if (!isHostAllowed(hostname, allowedHosts)) {
    throw ssrfError("Outbound URL host is not in the allowlist");
  }

  if (isBlockedHostname(hostname)) {
    throw ssrfError("Outbound URL targets a blocked local or internal host");
  }

  if (net.isIP(hostname) !== 0 && isPrivateIp(hostname)) {
    throw ssrfError("Outbound URL targets a private or metadata IP address");
  }

  return parsed;
}

/**
 * Validates an outbound URL and verifies via DNS lookup that every resolved IP
 * is globally routable (blocks DNS records pointing to loopback/RFC1918/metadata IPs).
 *
 * @param {string} rawUrl
 * @param {object} [options]
 * @param {boolean} [options.requireHttps=true]
 * @param {string[]} [options.allowedHosts=[]]
 * @param {Function} [options.lookupFn]
 * @returns {Promise<URL>}
 */
async function assertSafeOutboundUrl(
  rawUrl,
  {
    requireHttps = true,
    allowedHosts = [],
    lookupFn = (hostname) => dns.promises.lookup(hostname, { all: true, verbatim: true }),
  } = {},
) {
  const parsed = validateOutboundUrl(rawUrl, { requireHttps, allowedHosts });
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");

  if (net.isIP(hostname) !== 0) {
    return parsed;
  }

  let addresses;
  try {
    addresses = await lookupFn(hostname);
  } catch {
    throw ssrfError("Outbound URL hostname could not be resolved");
  }

  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw ssrfError("Outbound URL hostname did not resolve to any address");
  }

  for (const record of addresses) {
    const addr = typeof record === "string" ? record : record?.address;
    if (isPrivateIp(addr)) {
      throw ssrfError("Outbound URL resolves to a private or metadata IP address");
    }
  }

  return parsed;
}

module.exports = {
  isPrivateIp,
  validateOutboundUrl,
  assertSafeOutboundUrl,
};
