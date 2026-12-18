import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OnboardingTour from "../src/components/common/OnboardingTour";
import DashboardHeader from "../src/components/dashboard/DashboardHeader";
import TrailReadinessStrip from "../src/components/dashboard/TrailReadinessStrip";
import {
  DAY_MS,
  INACTIVITY_RETRIGGER_MS,
  TOUR_STORAGE_KEY,
  completeTour,
  dismissTour,
  getTourResumeStep,
  getTourStorageKey,
  pauseTourAtStep,
  shouldAutoStartTour,
  triggerOnboardingTour,
} from "../src/lib/onboardingTour";
import {
  READINESS_STORAGE_KEY,
  evaluateSafetyReadiness,
  getReadinessStorageKey,
  recordSafetyCheckIn,
  recordSessionPresence,
} from "../src/lib/safetyReadiness";
import { ThemeProvider } from "../src/context/ThemeContext";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", username: "alpine_op", email: "op@trailguard.test" },
  }),
}));

describe("onboardingTour logic & interactive spotlight component", () => {
  beforeEach(() => {
    localStorage.removeItem(TOUR_STORAGE_KEY);
    localStorage.removeItem(getTourStorageKey("user-1"));
    localStorage.removeItem(getTourStorageKey("user-a"));
    localStorage.removeItem(getTourStorageKey("user-b"));
    localStorage.removeItem(READINESS_STORAGE_KEY);
    localStorage.removeItem(getReadinessStorageKey("user-1"));
    localStorage.removeItem(getReadinessStorageKey("user-a"));
    localStorage.removeItem(getReadinessStorageKey("user-b"));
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

    // Skip closes tour and persists dismissal under scoped user key
    fireEvent.click(screen.getByRole("button", { name: /Skip tour/i }));
    expect(
      screen.queryByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeNull();
    expect(localStorage.getItem(getTourStorageKey("user-1"))).toBeTruthy();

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
    act(() => {
      triggerOnboardingTour("manual");
    });
    expect(
      screen.getByRole("dialog", { name: /TrailGuard Interactive Control Tour/i })
    ).toBeTruthy();
  });

  it("isolates onboarding state per userId and preserves resume step when paused on CTA", () => {
    const t0 = 1_700_000_000_000;
    completeTour(t0, undefined, "user-a");

    expect(shouldAutoStartTour({ user: { id: "user-a" }, now: t0 + DAY_MS })).toEqual({
      shouldStart: false,
      reason: null,
    });
    expect(shouldAutoStartTour({ user: { id: "user-b" }, now: t0 + DAY_MS })).toEqual({
      shouldStart: true,
      reason: "first_visit",
    });

    pauseTourAtStep(2, t0 + 1000, undefined, "user-b");
    expect(getTourResumeStep({ user: { id: "user-b" } })).toBe(2);
    expect(shouldAutoStartTour({ user: { id: "user-b" }, now: t0 + 2000 })).toEqual({
      shouldStart: true,
      reason: "first_visit",
    });

    completeTour(t0 + 3000, undefined, "user-b");
    expect(getTourResumeStep({ user: { id: "user-b" } })).toBe(0);
  });

  it("tracks consecutive daily safety check-in streaks, 7-29d re-checks, and 30d+ returning operator dialog", () => {
    const day1 = new Date(2026, 11, 1, 9, 0, 0).getTime();
    const day2 = new Date(2026, 11, 2, 10, 0, 0).getTime();
    const day12 = new Date(2026, 11, 12, 10, 0, 0).getTime();
    const day45 = day12 + 33 * DAY_MS;
    const user = {
      id: "user-1",
      phoneNumber: "+919876543210",
      emergencyContactName: "Riya",
      emergencyContactPhone: "+919811112222",
      height: 175,
      weight: 70,
    };

    recordSafetyCheckIn({ user, now: day1 });
    let state = evaluateSafetyReadiness({
      user,
      selectedDevice: { deviceId: "TG-01", deviceName: "Alpha" },
      now: day1,
    });
    expect(state.currentStreak).toBe(1);
    expect(state.readinessScore).toBe(100);
    expect(state.milestones.find((m) => m.id === "first_checkin")?.unlocked).toBe(true);

    // Consecutive day extends streak to 2
    recordSafetyCheckIn({ user, now: day2 });
    state = evaluateSafetyReadiness({
      user,
      selectedDevice: { deviceId: "TG-01", deviceName: "Alpha" },
      now: day2,
    });
    expect(state.currentStreak).toBe(2);
    expect(state.bestStreak).toBe(2);

    // Returning 10 days later triggers compact returning_recheck without losing bestStreak
    recordSessionPresence({ user, now: day12 });
    state = evaluateSafetyReadiness({ user, now: day12 });
    expect(state.returningTier).toBe("returning_recheck");
    expect(state.needsRecheck).toBe(true);
    expect(state.brokenFromStreak).toBe(2);

    // Returning after 33 days opens Pre-Trail Safety Re-Check dialog instead of beginner tour
    completeTour(day12, undefined, "user-1");
    vi.useFakeTimers();
    try {
      vi.setSystemTime(day45);
      render(
        <ThemeProvider>
          <MemoryRouter initialEntries={["/dashboard"]}>
            <TrailReadinessStrip user={user} selectedDevice={{ deviceId: "TG-01" }} />
            <OnboardingTour />
          </MemoryRouter>
        </ThemeProvider>
      );

      const recheckDialog = screen.getByRole("dialog", {
        name: /TrailGuard Returning Operator Safety Check/i,
      });
      expect(recheckDialog).toBeTruthy();
      expect(screen.getByText(/Pre-Trail Safety Re-Check/i)).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: /Confirm Ready & Check In/i }));
      expect(
        screen.queryByRole("dialog", { name: /TrailGuard Returning Operator Safety Check/i })
      ).toBeNull();
      expect(screen.getByText(/Checked in today/i)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
