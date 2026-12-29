import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import History from "../src/pages/History";
import {
  isValidCoordinate,
  prepareFallIncidents,
  computeFallStats,
  filterFallIncidents,
} from "../src/utils/incidentHistory";

const mockRefreshHistory = vi.fn();
const mockUpdateFallLocally = vi.fn();
const mockSetRange = vi.fn();
const mockUpdateStatus = vi.fn();

let mockHistoryState = {};

vi.mock("../src/context/DeviceContext", () => ({
  useDevices: () => ({
    selectedDevice: { deviceId: "TRAILGUARD-DEMO-001", deviceName: "TrailGuard Wearable" },
    selectedDeviceId: "TRAILGUARD-DEMO-001",
  }),
}));

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { email: "rahul@example.com", username: "rahul_hikes" },
  }),
}));

vi.mock("../src/components/app/AppLayout", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

vi.mock("../src/components/LiveMap", () => ({
  default: ({ latitude, longitude }) => (
    <div data-testid="mock-live-map">
      {latitude},{longitude}
    </div>
  ),
}));

vi.mock("../src/components/rescue/ActiveRescueQueueModal", () => ({
  default: ({ isOpen, initialIncident }) =>
    isOpen ? <div data-testid="mock-rescue-modal">{initialIncident?._id || "modal"}</div> : null,
}));

vi.mock("../src/hooks/useTelemetryHistory", () => ({
  HISTORY_RANGES: [
    { label: "1h", hours: 1 },
    { label: "6h", hours: 6 },
    { label: "24h", hours: 24 },
    { label: "3d", hours: 72 },
    { label: "7d", hours: 168 },
  ],
  useTelemetryHistory: () => mockHistoryState,
}));

vi.mock("../src/lib/apiClient", () => ({
  fallsApi: {
    updateStatus: (...args) => mockUpdateStatus(...args),
  },
  historyRequestsApi: {
    create: vi.fn().mockResolvedValue({ requestId: "req-1", status: "pending" }),
    pending: vi.fn().mockResolvedValue([]),
    outgoing: vi.fn().mockResolvedValue([]),
    respond: vi.fn().mockResolvedValue({ status: "fulfilled" }),
    snapshot: vi.fn().mockResolvedValue({ payload: { vitals: [], environment: [], locations: [] } }),
  },
}));

describe("incidentHistory utilities", () => {
  it("validates coordinates strictly without treating null or empty strings as 0", () => {
    expect(isValidCoordinate(20.2961)).toBe(true);
    expect(isValidCoordinate(0)).toBe(true);
    expect(isValidCoordinate(null)).toBe(false);
    expect(isValidCoordinate(undefined)).toBe(false);
    expect(isValidCoordinate("")).toBe(false);
    expect(isValidCoordinate(NaN)).toBe(false);
  });

  it("prepares, sorts, and filters incidents cleanly", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    const falls = [
      {
        _id: "fall-old",
        timestamp: "2026-11-30T10:00:00Z",
        severity: "minor",
        status: "resolved",
        latitude: null,
        longitude: null,
      },
      {
        _id: "fall-new",
        timestamp: "2026-12-01T11:30:00Z",
        severity: "severe",
        status: "detected",
        totalAcceleration: 3.4,
        tiltAngle: 72,
        latitude: 20.3085,
        longitude: 85.8465,
      },
    ];

    const prepared = prepareFallIncidents(falls, now);
    expect(prepared[0].raw._id).toBe("fall-new");
    expect(prepared[0].hasValidLocation).toBe(true);
    expect(prepared[1].hasValidLocation).toBe(false);
    expect(prepared[1].coordText).toBe("Location unavailable");

    const stats = computeFallStats(prepared);
    expect(stats).toEqual({
      all: 2,
      severe: 1,
      moderate: 0,
      minor: 1,
      unresolved: 1,
    });

    const filteredByWindow = filterFallIncidents(prepared, {
      rangeHours: 2,
      nowMs: now.getTime(),
    });
    expect(filteredByWindow).toHaveLength(1);
    expect(filteredByWindow[0].raw._id).toBe("fall-new");

    const filteredByImpact = filterFallIncidents(prepared, { query: "3.4g" });
    expect(filteredByImpact).toHaveLength(1);
    expect(filteredByImpact[0].raw._id).toBe("fall-new");
  });
});

describe("History Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/history");
    Element.prototype.scrollIntoView = vi.fn();
    mockHistoryState = {
      range: 24,
      setRange: mockSetRange,
      customWindow: null,
      applyCustomRange: vi.fn(),
      activeSnapshotMeta: null,
      loadFulfilledSnapshot: vi.fn(),
      falls: [
        {
          _id: "fall-1",
          deviceId: "TRAILGUARD-DEMO-001",
          timestamp: "2026-12-01T08:30:00Z",
          severity: "severe",
          status: "detected",
          totalAcceleration: 3.2,
          tiltAngle: 68,
          latitude: 20.30852,
          longitude: 85.84646,
        },
      ],
      loading: false,
      error: null,
      refreshHistory: mockRefreshHistory,
      updateFallLocally: mockUpdateFallLocally,
      hrPoints: [72, 74],
      spo2Points: [98, 99],
      tempPoints: [24, 25],
      humidityPoints: [55, 56],
      pressurePoints: [1012, 1013],
      trail: [{ latitude: 20.301, longitude: 85.821 }],
    };
  });

  it("renders incident timeline skeletons instead of safe empty text while loading", () => {
    mockHistoryState.loading = true;
    mockHistoryState.falls = [];
    mockHistoryState.trail = [];

    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    expect(screen.getByLabelText("Loading fall incident timeline")).toBeInTheDocument();
    expect(screen.queryByText(/Zero fall incidents/i)).not.toBeInTheDocument();
  });

  it("surfaces error state with retry button instead of safe status on API failure", () => {
    mockHistoryState.error = "Network timeout";
    mockHistoryState.falls = [];

    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Network timeout");
    expect(screen.getByText(/Unable to verify fall history right now/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(mockRefreshHistory).toHaveBeenCalledTimes(1);
  });

  it("supports locating an incident on map, opening triage modal, and resolving status", async () => {
    mockUpdateStatus.mockResolvedValueOnce({ _id: "fall-1", status: "resolved" });

    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Locate/i }));
    expect(screen.getByTestId("mock-live-map")).toHaveTextContent("20.30852,85.84646");

    fireEvent.click(screen.getByRole("button", { name: /Triage/i }));
    expect(screen.getByTestId("mock-rescue-modal")).toHaveTextContent("fall-1");

    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    await waitFor(() => {
      expect(mockUpdateStatus).toHaveBeenCalledWith("fall-1", "resolved");
      expect(mockUpdateFallLocally).toHaveBeenCalledWith("fall-1", { status: "resolved" });
    });
  });

  it("opens custom date range and consent request drawer", async () => {
    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    const toggleBtn = screen.getByRole("button", { name: /Custom Range \/ Request User/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Apply Range" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Request From User/i })).toBeInTheDocument();
    });
  });

  it("switches cleanly between Incidents & Map, Location Data, and Telemetry Charts segments", () => {
    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    // Default segment: Incidents & Map (5 charts hidden to avoid clutter)
    expect(screen.getByText("Fall Incidents Timeline")).toBeInTheDocument();
    expect(screen.getByText("GPS Route & Location Trail")).toBeInTheDocument();
    expect(screen.queryByText("Heart Rate")).toBeNull();

    // Switch to Location Data
    fireEvent.click(screen.getByRole("button", { name: "Location Data" }));
    expect(screen.queryByText("Fall Incidents Timeline")).toBeNull();
    expect(screen.getByText("GPS Route & Location Trail")).toBeInTheDocument();

    // Switch to Telemetry Charts and toggle Biometrics filter
    fireEvent.click(screen.getByRole("button", { name: "Telemetry Charts" }));
    expect(screen.getByText("Heart Rate")).toBeInTheDocument();
    expect(screen.getByText("Pressure")).toBeInTheDocument();
    expect(window.location.search).toContain("view=charts");

    fireEvent.click(screen.getByRole("button", { name: "Biometrics (2)" }));
    expect(screen.getByText("Heart Rate")).toBeInTheDocument();
    expect(screen.queryByText("Pressure")).toBeNull();
    expect(window.location.search).toContain("metric=vitals");
  });

  it("supports bulk selection and bulk resolving incidents from the timeline", async () => {
    mockUpdateStatus.mockResolvedValue({ _id: "fall-1", status: "resolved" });

    render(
      <BrowserRouter>
        <History />
      </BrowserRouter>,
    );

    const checkbox = screen.getByRole("checkbox", { name: /Select incident/i });
    fireEvent.click(checkbox);

    expect(screen.getByRole("region", { name: "Bulk incident actions" })).toHaveTextContent(
      "1 incident selected",
    );

    fireEvent.click(screen.getByRole("button", { name: "Resolve Selected" }));

    await waitFor(() => {
      expect(mockUpdateStatus).toHaveBeenCalledWith("fall-1", "resolved");
      expect(mockUpdateFallLocally).toHaveBeenCalledWith("fall-1", { status: "resolved" });
    });
  });
});
