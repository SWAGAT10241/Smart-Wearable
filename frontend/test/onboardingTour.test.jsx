import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OnboardingTour from "../src/components/common/OnboardingTour";
import DashboardHeader from "../src/components/dashboard/DashboardHeader";
import {
  INACTIVITY_RETRIGGER_MS,
  TOUR_STORAGE_KEY,
  completeTour,
  dismissTour,
  shouldAutoStartTour,
  triggerOnboardingTour,
} from "../src/lib/onboardingTour";
import { ThemeProvider } from "../src/context/ThemeContext";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", username: "alpine_op", email: "op@trailguard.test" },
  }),
}));

describe("onboardingTour logic & interactive spotlight component", () => {
  beforeEach(() => {
    localStorage.removeItem(TOUR_STORAGE_KEY);
  });

  it("auto-starts on first visit, suppresses within 30 days, and retriggers after 1-3+ months (30+ days) inactivity", () => {
    const t0 = 1_700_000_000_000;
    const user = { id: "user-1" };

    expect(shouldAutoStartTour({ user, now: t0 })).toEqual({
      shouldStart: true,
      reason: "first_visit",
    });

    completeTour(t0);
    // 7 days later -> should NOT retrigger
    expect(shouldAutoStartTour({ user, now: t0 + 7 * 24 * 60 * 60 * 1000 })).toEqual({
      shouldStart: false,
      reason: null,
    });

    dismissTour(t0 + 120_000);
    expect(shouldAutoStartTour({ user, now: t0 + 14 * 24 * 60 * 60 * 1000 })).toEqual({
      shouldStart: false,
      reason: null,
    });

    // Returning after 1 month (30 days), 2 months, or 3 months triggers refresher tour
    expect(
      shouldAutoStartTour({ user, now: t0 + 120_000 + INACTIVITY_RETRIGGER_MS })
    ).toEqual({
      shouldStart: true,
      reason: "returning_inactive",
    });
  });

  it("renders interactive 6-step spotlight tour on /dashboard, supports Next/Skip, and replays via Guide button", () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <DashboardHeader selectedDevice={null} lastSeen={null} notifications={[]} />
          <OnboardingTour />
        </MemoryRouter>
      </ThemeProvider>
    );

    // Auto-started Step 1
    expect(
      screen.getByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeTruthy();
    expect(screen.getByText(/Wearable Status & Battery Link/i)).toBeTruthy();
    expect(screen.getByText("1/6")).toBeTruthy();

    // Advance via Next button -> Step 2
    fireEvent.click(screen.getByRole("button", { name: /^Next$/i }));
    expect(screen.getByText(/Quick Search \(⌘K\) & Alerts/i)).toBeTruthy();
    expect(screen.getByText("2/6")).toBeTruthy();

    // Advance via keyboard ArrowRight -> Step 3
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Real-Time Vitals & Environment Grid/i)).toBeTruthy();
    expect(screen.getByText("3/6")).toBeTruthy();

    // Skip closes tour and persists dismissal
    fireEvent.click(screen.getByRole("button", { name: /Skip tour/i }));
    expect(
      screen.queryByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeNull();
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBeTruthy();

    // Replay anytime using the DashboardHeader Guide button
    fireEvent.click(screen.getByRole("button", { name: /Start Guided Control Tour/i }));
    expect(
      screen.getByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeTruthy();
    expect(screen.getByText("1/6")).toBeTruthy();

    // Also supports programmatic trigger
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeNull();
    triggerOnboardingTour("manual");
  });
});
