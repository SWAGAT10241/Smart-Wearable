import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Dashboard from "../src/pages/Dashboard";
import Activity from "../src/pages/Activity";
import MobileNav from "../src/components/app/MobileNav";
import RecentEventsCard from "../src/components/dashboard/RecentEventsCard";
import { ThemeProvider } from "../src/context/ThemeContext";

vi.mock("../src/lib/apiClient", () => ({
  emergencyApi: {
    activeSessions: vi.fn().mockResolvedValue({ sessions: [] }),
    joinSession: vi.fn().mockResolvedValue({}),
    updateStatus: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", username: "alpine_op", email: "op@trailguard.test" },
    loading: false,
    logout: () => {},
  }),
}));

vi.mock("../src/context/DeviceContext", () => ({
  useDevices: () => ({
    selectedDevice: { deviceId: "TG-01", deviceName: "Alpha Node" },
    selectedDeviceId: "TG-01",
  }),
}));

vi.mock("../src/context/LiveDataContext", () => ({
  useLiveData: () => ({
    activeFall: null,
  }),
}));

vi.mock("../src/components/LiveMap", () => ({
  default: () => <div data-testid="mock-live-map">Map Mock</div>,
}));

vi.mock("../src/hooks/useDashboardData", () => ({
  useDashboardData: () => ({
    hr: { heartRate: 74, spo2: 98 },
    env: { temperature: 22.5, humidity: 48, pressure: 1013.2 },
    loc: { latitude: 30.12345, longitude: 78.54321 },
    hasLocation: true,
    activity: {
      distance: 6.4,
      duration: "01:42:00",
      durationMs: 6_120_000,
      elevationGain: 320,
      distancePoints: [1, 2, 4, 6.4],
      durationPoints: [20, 40, 80, 102],
      elevationPoints: [100, 180, 260, 320],
      caloriePoints: [80, 160, 240, 310],
    },
    calories: 310,
    recentFalls: [],
    trail: [
      { latitude: 30.1, longitude: 78.5, altitude: 400, timestamp: "2026-12-09T08:00:00.000Z" },
      { latitude: 30.12345, longitude: 78.54321, altitude: 720, timestamp: "2026-12-09T09:42:00.000Z" },
    ],
    vitalsHistory: [{ heartRate: 72 }, { heartRate: 74 }],
    environmentHistory: [
      { temperature: 22, humidity: 47, pressure: 1013 },
      { temperature: 22.5, humidity: 48, pressure: 1013.2 },
    ],
    vitalStats: {},
    environmentStats: {},
    heartRateStats: { min: 64, average: 73, max: 92 },
    spo2Stats: { min: 96, average: 98, max: 99 },
    temperatureStats: { min: 20, max: 24 },
    humidityStats: { min: 44, average: 47, max: 52 },
    pressureStats: { min: 1012, average: 1013, max: 1014 },
    heartRateTimestamp: null,
    environmentTimestamp: null,
    locationUpdatedText: "Just now",
    notifications: [],
    lastSeen: null,
    loading: false,
  }),
}));

describe("Dashboard priority hierarchy & click-to-open navigation", () => {
  it("renders safety panels + compact KPI strip + clickable Activity link on /dashboard and opens SensorDetailModal with Prev/Next", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Dashboard />
        </MemoryRouter>
      </ThemeProvider>
    );

    // High priority panels & navigation links
    expect(screen.getByText("Live Field Location")).toBeTruthy();
    expect(screen.getByText("Incident Monitor")).toBeTruthy();
    expect(await screen.findByTestId("mock-live-map")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Expand map view/i }));
    expect(screen.getByRole("button", { name: /Collapse map view/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Collapse map view/i }));
    expect(screen.getByRole("button", { name: /Expand map view/i })).toBeTruthy();
    const historyLinks = screen.getAllByRole("link", { name: /^History$/i });
    expect(historyLinks.length).toBeGreaterThanOrEqual(2);
    expect(historyLinks.every((l) => l.getAttribute("href") === "/history")).toBe(true);
    expect(screen.queryByRole("link", { name: /^Activity$/i })).toBeNull();

    // Clicking Activity Details opens ActivityDetailModal directly without switching routes
    fireEvent.click(screen.getByRole("button", { name: /Activity Details/i }));
    const activityDialog = screen.getByRole("dialog", { name: /Today's Trail Activity Details/i });
    expect(activityDialog).toBeTruthy();
    expect(within(activityDialog).getByText("Pace & Speed")).toBeTruthy();
    expect(within(activityDialog).getByText("Elevation & Waypoints")).toBeTruthy();
    fireEvent.click(within(activityDialog).getByRole("button", { name: /Close activity modal/i }));

    // Inline 4-chart ActivitySummary is NOT crowded onto /dashboard
    expect(screen.queryByText("Today's telemetry metrics and physiological energy expenditure")).toBeNull();

    // Clicking a compact sensor card opens SensorDetailModal and supports Next cycling
    fireEvent.click(screen.getByRole("button", { name: /Inspect HEART RATE chart and stats/i }));
    const dialog = screen.getByRole("dialog", { name: /HEART RATE Telemetry Details/i });
    expect(dialog).toBeTruthy();
    expect(screen.getByText("Sensor 1 of 5")).toBeTruthy();
    expect(screen.getByText("Normal Range: 60 - 100 bpm")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /^Next$/i }));
    expect(screen.getByRole("dialog", { name: /BLOOD OXYGEN Telemetry Details/i })).toBeTruthy();
    expect(screen.getByText("Sensor 2 of 5")).toBeTruthy();
  });

  it("renders clean 3-tab MobileNav without duplicate Activity tab and pure movement /activity route", () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/activity"]}>
          <Activity />
          <MobileNav />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText("Trail Activity")).toBeTruthy();
    expect(screen.getByText("Activity Summary")).toBeTruthy();
    expect(screen.getByText("Pace & Speed")).toBeTruthy();
    expect(screen.getByText("Elevation & Waypoints")).toBeTruthy();
    expect(screen.getByText("Distance Progression")).toBeTruthy();
    expect(screen.getByText("Cumulative Elevation Gain")).toBeTruthy();
    expect(screen.queryByText("Recorded Trail Route (24h)")).toBeNull();
    expect(screen.queryByRole("link", { name: /^Activity$/i })).toBeNull();
    const dashboardLinks = screen.getAllByRole("link", { name: /Dashboard/i });
    expect(dashboardLinks.some((link) => link.getAttribute("href") === "/dashboard")).toBe(true);
  });

  it("opens updated Rescue Dispatch & Triage modal without fake placeholders when clicking a detected incident", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <RecentEventsCard
            recentFalls={[
              {
                _id: "fall-42",
                severity: "severe",
                status: "detected",
                deviceId: "TG-01",
                timestamp: "2026-12-09T10:00:00.000Z",
              },
            ]}
          />
        </MemoryRouter>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText(/severe impact event/i));
    const dialog = await screen.findByRole("dialog", { name: /Rescue Dispatch and Triage/i });
    expect(dialog).toBeTruthy();
    expect(within(dialog).getByText("Kinematic Risk Breakdown")).toBeTruthy();
    expect(screen.queryByText("rahul_hikes")).toBeNull();
    expect(within(dialog).getAllByText("alpine_op").length).toBeGreaterThanOrEqual(1);
  });
});
