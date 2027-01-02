import { useState, useRef } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import ChartCard from "../src/components/charts/ChartCard";
import ActivitySummary from "../src/components/ActivitySummary";
import Breadcrumb from "../src/components/common/Breadcrumb";
import { pruneExpiredDrafts } from "../src/hooks/useDraftAutosave";
import { runWhenIdle } from "../src/utils/prefetch";
import { useDialogFocusRestore } from "../src/hooks/useDialogFocusRestore";
import Contact from "../src/pages/Contact";
import CompleteProfile from "../src/pages/CompleteProfile";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u1", email: "hiker@trailguard.test" },
    refreshUser: vi.fn(),
  }),
}));

vi.mock("../src/context/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("../src/lib/apiClient", () => ({
  authApi: { completeProfile: vi.fn() },
}));

function DialogHost({ suppressNextRestore = false }) {
  const [open, setOpen] = useState(false);
  const skipRestoreRef = useRef(false);
  useDialogFocusRestore(open, { skipRestoreRef });
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open Dialog
      </button>
      {open && (
        <div role="dialog" aria-modal="true">
          <button
            type="button"
            onClick={() => {
              if (suppressNextRestore) {
                skipRestoreRef.current = true;
              }
              setOpen(false);
            }}
          >
            Close Dialog
          </button>
        </div>
      )}
    </div>
  );
}

describe("Parts 6-8 UI/UX & Accessibility Polish", () => {
  it("renders plain-language chart summary on ChartCard for populated and empty datasets", () => {
    const { rerender } = render(
      <ChartCard title="Heart Rate" points={[68, 74, 80]} unit="BPM" />,
    );
    const summaryText =
      "Heart Rate: latest 80 BPM, ranging 68 to 80 BPM (avg 74 BPM) across 3 readings.";
    expect(screen.getByRole("figure", { name: summaryText })).toBeInTheDocument();
    expect(screen.getByText(summaryText)).toBeInTheDocument();

    rerender(<ChartCard title="SpO2" points={[]} unit="%" />);
    expect(
      screen.getByText("SpO2: no readings recorded yet."),
    ).toBeInTheDocument();
  });

  it("renders accessible metric trend summaries on ActivitySummary figures", () => {
    const { rerender } = render(
      <ActivitySummary
        distance={6.4}
        duration="01:20:00"
        elevationGain={320}
        calories={450}
        distancePoints={[1.2, 3.8, 6.4]}
        durationPoints={[0, 2400000, 4800000]}
        caloriePoints={[120, 290, 450]}
      />,
    );
    expect(
      screen.getByRole("figure", {
        name: "DISTANCE: 6.4 km, trend range 1.2 to 6.4 across 3 samples.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("figure", {
        name: "DURATION: 01:20:00, trend range 00:00:00 to 01:20:00 across 3 samples.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "CALORIES: 450 kcal, trend range 120 to 450 across 3 samples.",
      ),
    ).toBeInTheDocument();

    rerender(<ActivitySummary duration="1h 20m" />);
    expect(
      screen.getByRole("figure", {
        name: "DURATION: 1h 20m, no trend samples recorded.",
      }),
    ).toBeInTheDocument();
  });

  it("restores focus to the triggering element when a dialog closes", () => {
    render(<DialogHost />);
    const trigger = screen.getByRole("button", { name: "Open Dialog" });
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const closeBtn = screen.getByRole("button", { name: "Close Dialog" });
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.click(closeBtn);
    expect(document.activeElement).toBe(trigger);
  });

  it("exposes semantic autoComplete hints on Contact and CompleteProfile forms", () => {
    const { unmount } = render(
      <MemoryRouter>
        <Contact />
      </MemoryRouter>,
    );
    expect(screen.getByPlaceholderText("Your name")).toHaveAttribute(
      "autocomplete",
      "name",
    );
    expect(screen.getByPlaceholderText("you@example.com")).toHaveAttribute(
      "autocomplete",
      "email",
    );
    unmount();

    render(
      <MemoryRouter>
        <CompleteProfile />
      </MemoryRouter>,
    );
    expect(screen.getByPlaceholderText("Enter phone number")).toHaveAttribute(
      "autocomplete",
      "tel",
    );
  });

  it("suppresses trigger focus restore when handing off to another modal", () => {
    render(<DialogHost suppressNextRestore />);
    const trigger = screen.getByRole("button", { name: "Open Dialog" });
    trigger.focus();

    fireEvent.click(trigger);
    const closeBtn = screen.getByRole("button", { name: "Close Dialog" });
    closeBtn.focus();
    fireEvent.click(closeBtn);
    expect(document.activeElement).not.toBe(trigger);
  });

  it("enforces scrollbar-gutter: stable, tg-cv-auto sections, and dark-mode optical readability", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/index.css"),
      "utf8",
    );
    const landing = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/Landing.jsx"),
      "utf8",
    );
    const fallAlertModal = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/FallAlertModal.jsx"),
      "utf8",
    );
    expect(css).toContain("scrollbar-gutter: stable;");
    expect(css).toContain("--color-grayscale-120: oklch(0.92 0.006 240);");
    expect(css).toContain("font-weight: 380;");
    expect(css).toContain("content-visibility: auto;");
    expect(css).toContain("::selection");
    expect(css).toContain("caret-color:");
    expect(css).toContain("scrollbar-color:");
    expect(landing).toContain("tg-cv-auto");
    expect(landing).not.toContain("Motion3DCard");
    expect(landing).not.toContain("01 · AUTONOMOUS DISPATCH");
    expect(fallAlertModal).toContain("hasStableGutter");
  });

  it("renders accessible Breadcrumb navigation and prunes expired drafts when idle", async () => {
    render(
      <MemoryRouter>
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Trail Activity" },
          ]}
        />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByText("Trail Activity")).toHaveAttribute(
      "aria-current",
      "page",
    );

    const store = new Map([
      ["trailguard:draft:old", JSON.stringify({ value: { a: 1 }, savedAt: 1000 })],
      ["trailguard:draft:fresh", JSON.stringify({ value: { a: 2 }, savedAt: 9_999_999 })],
      ["unrelated:key", "keep"],
    ]);
    const fakeStorage = {
      get length() {
        return store.size;
      },
      key: (i) => Array.from(store.keys())[i],
      getItem: (k) => store.get(k) ?? null,
      removeItem: (k) => store.delete(k),
    };

    const pruned = await new Promise((resolve) => {
      runWhenIdle(() => {
        resolve(
          pruneExpiredDrafts({
            maxAgeMs: 60_000,
            now: 10_000_000,
            storage: fakeStorage,
          }),
        );
      });
    });

    expect(pruned).toBe(1);
    expect(store.has("trailguard:draft:old")).toBe(false);
    expect(store.has("trailguard:draft:fresh")).toBe(true);
    expect(store.has("unrelated:key")).toBe(true);
  });

  it("enforces concentric corner radii without nested mismatched rounded-xl/lg collisions", () => {
    const read = (relPath) =>
      fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");

    const landing = read("src/pages/Landing.jsx");
    const historyShare = read("src/components/history/HistorySharePanel.jsx");
    const pricing = read("src/pages/Pricing.jsx");
    const deviceCard = read("src/components/devices/DeviceCard.jsx");
    const skeleton = read("src/components/common/Skeleton.jsx");
    const authLayout = read("src/components/auth/AuthLayout.jsx");
    const searchModal = read("src/components/common/SearchModal.jsx");
    const css = read("src/index.css");
    const historyPage = read("src/pages/History.jsx");
    const docsPage = read("src/pages/Docs.jsx");

    expect(landing).not.toContain("rounded-xl border p-3");
    expect(landing).not.toContain("rounded-lg border p-4");
    expect(landing).not.toContain("rounded-xl border px-3.5");
    expect(historyShare).toContain(
      "rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5",
    );
    expect(historyShare).toContain(
      "rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-2.5",
    );
    expect(pricing).toContain("rounded-[var(--card-radius)] border border-(--border-success)");
    expect(pricing).toContain("rounded-[var(--card-radius)] border border-(--border-default)");
    expect(deviceCard).toContain("rounded-[var(--tile-radius)] border p-4");
    expect(skeleton).toContain('rounded = "rounded-[var(--radius-md)]"');
    expect(authLayout).toContain("rounded-[var(--radius-md)] border-[1.5px]");
    expect(searchModal).toContain("rounded-[var(--radius-sm)] border");
    expect(searchModal).toContain("animate-search-expand");
    expect(searchModal).toContain("animate-search-scrim");
    expect(searchModal).toContain("animate-search-follow");
    expect(searchModal).not.toContain("animate-fadeIn");
    expect(css).toContain("@keyframes tg-search-expand-in");
    expect(css).toContain("@keyframes tg-search-scrim-in");
    expect(css).toContain("@keyframes tg-search-follow-in");
    expect(css).toContain(".tg-search-rail");
    expect(historyPage).toContain("tg-search-rail");
    expect(docsPage).toContain("tg-search-rail");
  });

  it("replaces undefined animate-fadeIn and animate-in classes and restores Settings confirm focus", () => {
    const read = (relPath) =>
      fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
    const css = read("src/index.css");
    const settings = read("src/pages/Settings.jsx");
    const offlineBanner = read("src/components/common/OfflineBanner.jsx");

    expect(css).toContain(".animate-fade-in");
    expect(css).toContain(".animate-surface-in");
    expect(css).toContain("@keyframes tg-surface-in");
    expect(css).toContain("--radius-card: 1.5rem;");
    expect(css).toContain("--concentric-outer: var(--radius-card);");
    expect(css).toContain("--concentric-pad: 0.75rem;");
    expect(css).toContain("--concentric-border: 0.0625rem;");
    expect(css).toContain("--card-padding: var(--space-4);");
    expect(css).toContain("--card-gap: var(--space-3);");
    expect(css).toContain("--page-section-gap: var(--space-6);");
    expect(read("src/components/dashboard/QuickStatsGrid.jsx")).toContain(
      "gap-[var(--space-3)]",
    );
    expect(read("src/pages/Activity.jsx")).not.toContain("var(--space-3-5)");
    const chartCard = read("src/components/charts/ChartCard.jsx");
    expect(chartCard).toContain("mb-3 flex items-start justify-between gap-3");
    expect(chartCard).toContain("mt-3 grid grid-cols-3 border-t");
    expect(chartCard).not.toContain("mb-3.5");
    expect(chartCard).not.toContain("mt-3.5");
    expect(css).toContain(".tg-concentric-card");
    expect(css).toContain(".tg-concentric-tile");
    expect(css).toContain(".tg-concentric-slot");
    expect(css).toContain("--btn-radius-lg: var(--radius-tile);");
    expect(css).toContain("corner-shape: superellipse(1.4);");
    expect(settings).toContain("tg-concentric-card");
    expect(settings).toContain("tg-concentric-tile");
    expect(settings).toContain("tg-concentric-slot");
    expect(settings).toContain("useDialogFocusRestore(Boolean(pendingDeviceConfirm))");
    expect(offlineBanner).toContain("rounded-[var(--radius-md)]");

    const srcRoot = path.resolve(process.cwd(), "src");
    const offenders = [];
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (/\.(js|jsx|ts|tsx)$/.test(ent.name)) {
          const content = fs.readFileSync(full, "utf8");
          if (/\banimate-fadeIn\b|\banimate-in\b/.test(content)) {
            offenders.push(path.relative(srcRoot, full));
          }
        }
      }
    };
    walk(srcRoot);
    expect(offenders).toEqual([]);
  });

  it("enforces size-based headline letter-spacing tokens and eliminates fractional app gaps", () => {
    const read = (relPath) =>
      fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
    const css = read("src/index.css");

    expect(css).toContain("--tracking-80: -0.015em;");
    expect(css).toContain("--tracking-40: 0em;");
    expect(css).toContain("--tracking-24: 0.009em;");
    expect(read("src/components/dashboard/DashboardHeader.jsx")).not.toContain(
      "tracking-[-0.03em]",
    );
    expect(read("src/pages/Activity.jsx")).not.toContain("tracking-[-0.03em]");
    expect(read("src/pages/Landing.jsx")).toContain("tracking-[var(--tracking-48)]");

    for (const rel of [
      "src/pages/Dashboard.jsx",
      "src/pages/Activity.jsx",
      "src/pages/Settings.jsx",
      "src/pages/History.jsx",
    ]) {
      const content = read(rel);
      expect(content).not.toMatch(/\bgap-(?:1\.5|2\.5)\b/);
    }
  });
});
