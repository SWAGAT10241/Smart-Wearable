import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const VERCEL_BYPASS_STATE_PATH = path.join(
  os.tmpdir(),
  "trailguard-vercel-bypass-state.json",
);

/**
 * Exchanges VERCEL_AUTOMATION_BYPASS_SECRET once against the deployment origin
 * over HTTPS so protection cookies stay host-scoped and never leak headers
 * to third-party domains (fonts, map tiles, etc.).
 */
export default async function globalSetup() {
  const baseUrl = process.env.BASE_URL;
  const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

  const emptyState = { cookies: [], origins: [] };
  if (!baseUrl || !bypassSecret) {
    fs.writeFileSync(VERCEL_BYPASS_STATE_PATH, JSON.stringify(emptyState));
    return;
  }

  const parsed = new URL(baseUrl);
  if (parsed.protocol !== "https:") {
    throw new Error(
      `VERCEL_AUTOMATION_BYPASS_SECRET requires https:// BASE_URL (got ${parsed.protocol})`,
    );
  }

  const response = await fetch(`${parsed.origin}/`, {
    headers: {
      "x-vercel-protection-bypass": bypassSecret,
      "x-vercel-set-bypass-cookie": "true",
    },
    redirect: "manual",
  });

  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];

  const cookies = setCookies
    .map((raw) => {
      const [pair] = raw.split(";");
      const eqIdx = pair.indexOf("=");
      if (eqIdx === -1) return null;
      return {
        name: pair.slice(0, eqIdx).trim(),
        value: pair.slice(eqIdx + 1).trim(),
        domain: parsed.hostname,
        path: "/",
        expires: -1,
        httpOnly: true,
        secure: true,
        sameSite: "None",
      };
    })
    .filter(Boolean);

  fs.writeFileSync(
    VERCEL_BYPASS_STATE_PATH,
    JSON.stringify({ cookies, origins: [] }),
  );
}
