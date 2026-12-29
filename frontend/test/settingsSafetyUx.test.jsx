import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Settings from "../src/pages/Settings";
import { ThemeProvider } from "../src/context/ThemeContext";
import { useTelemetryHistory } from "../src/hooks/useTelemetryHistory";

const mockCompleteProfile = vi.fn();
const mockRefreshUser = vi.fn();
const mockVitalsHistory = vi.fn();
const mockEnvHistory = vi.fn();
const mockLocationHistory = vi.fn();
const mockFallsAll = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  authApi: {
    completeProfile: (...args) => mockCompleteProfile(...args),
    listSessions: vi.fn().mockResolvedValue({ sessions: [] }),
    revokeSession: vi.fn().mockResolvedValue({}),
  },
  vitalsApi: {
    history: (...args) => mockVitalsHistory(...args),
  },
  environmentApi: {
    history: (...args) => mockEnvHistory(...args),
  },
  locationApi: {
    history: (...args) => mockLocationHistory(...args),
  },
  fallsApi: {
    all: (...args) => mockFallsAll(...args),
  },
  emergencyApi: {
    activeSessions: vi.fn().mockResolvedValue({ sessions: [] }),
    joinSession: vi.fn().mockResolvedValue({}),
    updateStatus: vi.fn().mockResolvedValue({}),
  },
}));

const MOCK_USER = {
  id: "user-safety-1",
  username: "trail_op",
  email: "op@trailguard.test",
  phoneNumber: "+919876543210",
  emergencyContactName: "Riya",
  emergencyContactPhone: "+919811112222",
  height: 175,
  weight: 70,
};

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: MOCK_USER,
    logout: vi.fn(),
    refreshUser: mockRefreshUser,
  }),
}));

vi.mock("../src/context/DeviceContext", () => ({
  useDevices: () => ({
    devices: [],
    selectedDevice: null,
    selectedDeviceId: null,
    selectDevice: vi.fn(),
    renameDevice: vi.fn(),
    updateDeviceStatus: vi.fn(),
    removeDevice: vi.fn(),
    refreshDevices: vi.fn(),
    loading: false,
  }),
}));

vi.mock("../src/context/LiveDataContext", () => ({
  useLiveData: () => ({
    ingestTelemetryFrame: vi.fn(),
    attachBleTelemetrySession: vi.fn(),
    bleConnectionState: "disconnected",
    setBleConnectionState: vi.fn(),
    deviceStatus: null,
    deviceStatusUpdatedAt: null,
  }),
}));

function HistoryHarness({ deviceId }) {
  const { range, setRange } = useTelemetryHistory(deviceId, 24);
  return (
    <div>
      <span data-testid="range">{range}</span>
      <button type="button" onClick={() => setRange(6)}>
        Switch 6h
      </button>
    </div>
  );
}

describe("Batch 3 UX & Request Cancellation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockCompleteProfile.mockResolvedValue({});
    mockRefreshUser.mockResolvedValue({});
    mockVitalsHistory.mockResolvedValue([]);
    mockEnvHistory.mockResolvedValue([]);
    mockLocationHistory.mockResolvedValue([]);
    mockFallsAll.mockResolvedValue([]);
  });

  it("explains why Save changes is disabled and shows unsaved-changes warning when edited", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/settings?tab=account"]}>
          <Settings />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Edit Info$/i }));

    const saveBtn = screen.getByRole("button", { name: /^Save changes$/i });
    expect(saveBtn.disabled).toBe(true);
    expect(
      screen.getByText(/Edit at least one field above to enable Save changes\./i),
    ).toBeTruthy();

    const contactInput = screen.getByDisplayValue("Riya");
    fireEvent.change(contactInput, { target: { name: "emergencyContactName", value: "Aarav" } });

    expect(saveBtn.disabled).toBe(false);
    expect(
      screen.getByText(/You have unsaved changes\. Save before leaving this page\./i),
    ).toBeTruthy();

    const unloadEvent = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unloadEvent);
    expect(unloadEvent.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /^Save changes$/i })).toBeNull();
    });
  });

  it("aborts superseded telemetry history requests when range changes", async () => {
    const firstSignals = [];
    mockVitalsHistory.mockImplementation((_id, _win, opts) => {
      firstSignals.push(opts?.signal);
      return new Promise(() => {});
    });

    render(<HistoryHarness deviceId="TG-99" />);
    expect(firstSignals).toHaveLength(1);
    expect(firstSignals[0]?.aborted).toBe(false);

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /Switch 6h/i }));
    });

    expect(firstSignals[0]?.aborted).toBe(true);
    expect(firstSignals).toHaveLength(2);
    expect(firstSignals[1]?.aborted).toBe(false);
  });
});
