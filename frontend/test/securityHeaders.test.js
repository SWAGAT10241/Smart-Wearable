import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const EXPECTED_HEADERS = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; script-src 'self' https://accounts.google.com/gsi/client; frame-src 'self' https://accounts.google.com/gsi/; worker-src 'self' blob:; child-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://tiles.openfreemap.org https://www.teaminfinitylabs.tech; connect-src 'self' https: wss: http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:*",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
};

function getCatchAllHeaders(vercelConfigPath) {
  const raw = fs.readFileSync(path.join(repoRoot, vercelConfigPath), "utf8");
  const config = JSON.parse(raw);
  const catchAllRule = (config.headers || []).find(
    (entry) => entry.source === "/(.*)",
  );
  expect(catchAllRule).toBeTruthy();

  return Object.fromEntries(
    catchAllRule.headers.map(({ key, value }) => [key, value]),
  );
}

describe("Web security headers (H-07)", () => {
  it("configures strict CSP, HSTS, and companion headers in root and frontend vercel.json", () => {
    for (const relPath of ["vercel.json", "frontend/vercel.json"]) {
      const headers = getCatchAllHeaders(relPath);
      expect(headers).toEqual(EXPECTED_HEADERS);
    }
  });

  it("blocks inline scripts, eval, and plugins in Content-Security-Policy", () => {
    const csp = EXPECTED_HEADERS["Content-Security-Policy"];
    expect(csp).toContain("script-src 'self' https://accounts.google.com/gsi/client;");
    expect(csp).toContain("frame-src 'self' https://accounts.google.com/gsi/;");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-eval'/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("https://tiles.openfreemap.org");
  });

  it("applies matching security headers in frontend/nginx.conf without child location add_header overrides", () => {
    const nginxConf = fs.readFileSync(
      path.join(repoRoot, "frontend/nginx.conf"),
      "utf8",
    );

    for (const [key, value] of Object.entries(EXPECTED_HEADERS)) {
      expect(nginxConf).toContain(`add_header ${key} "${value}" always;`);
    }

    const staticBlockMatch = nginxConf.match(
      /location ~\* \\.\(\?:css\|js\|[\s\S]*?\n\s*\}/,
    );
    expect(staticBlockMatch).toBeTruthy();
    expect(staticBlockMatch[0]).toContain("expires 1y;");
    expect(staticBlockMatch[0]).not.toContain("add_header");
  });
});
