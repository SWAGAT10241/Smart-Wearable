import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Safari/WebKit WCAG Accessibility Audits", () => {
  const routes = [
    { name: "Landing", path: "/" },
    { name: "Docs", path: "/docs" },
    { name: "Pricing", path: "/pricing" },
    { name: "Pilot", path: "/pilot" },
    { name: "Contact", path: "/contact" },
    { name: "Compliance", path: "/compliance" },
    { name: "About", path: "/about" },
    { name: "Login", path: "/login" },
    { name: "Register", path: "/register" },
  ];

  for (const { name, path } of routes) {
    test(`evaluates accessibility on ${name} (${path})`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("domcontentloaded");

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      // Ensure zero critical accessibility violations
      const criticalViolations = accessibilityScanResults.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );

      expect(criticalViolations).toEqual([]);
    });
  }
});

test.describe("WCAG 1.4.10 Reflow at 400% Zoom (320px CSS Viewport)", () => {
  const reflowRoutes = [
    { name: "Landing", path: "/" },
    { name: "Docs", path: "/docs" },
    { name: "Pricing", path: "/pricing" },
    { name: "Contact", path: "/contact" },
    { name: "Login", path: "/login" },
    { name: "Register", path: "/register" },
  ];

  for (const { name, path } of reflowRoutes) {
    test(`avoids horizontal overflow at 320px width on ${name} (${path})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await page.waitForLoadState("domcontentloaded");

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
    });
  }
});
