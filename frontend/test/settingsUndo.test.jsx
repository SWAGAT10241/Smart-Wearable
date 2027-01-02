import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Settings from "../src/pages/Settings";
import { ThemeProvider } from "../src/context/ThemeContext";

const mockUpdateDeviceStatus = vi.fn();
const mockRemoveDevice = vi.fn();
const mockCompleteProfile = vi.fn();
const mockRefreshUser = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  authApi: {
    completeProfile: (...args) => mockCompleteProfile(...args),
  },
  emergencyApi: {
    activeSessions: vi.fn().mockResolvedValue({ sessions: [] }),
    joinSession: vi.fn().mockResolvedValue({}),
    updateStatus: vi.fn().mockResolvedValue({}),
  },
}));

const MOCK_USER = {
  id: "user-1",
  username: "alpine_op",
  email: "op@trailguard.test",
  phoneNumber: "+919876543210",
  emergencyContactName: "Riya",
  emergencyContactPhone: "+919811112222",
  height: 175,
  weight: 70,
};

const MOCK_DEVICES = [
  {
    deviceId: "TG-01",
    deviceName: "Alpha Node",
    status: "active",
  },
];

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: MOCK_USER,
    logout: vi.fn(),
    refreshUser: mockRefreshUser,
  }),
}));

vi.mock("../src/context/DeviceContext", () => ({
  useDevices: () => ({
    devices: MOCK_DEVICES,
    selectedDevice: MOCK_DEVICES[0],
    selectedDeviceId: "TG-01",
    selectDevice: vi.fn(),
    renameDevice: vi.fn(),
    updateDeviceStatus: mockUpdateDeviceStatus,
    removeDevice: mockRemoveDevice,
    refreshDevices: vi.fn(),
    loading: false,
  }),
}));

vi.mock("../src/context/LiveDataContext", () => ({
  useLiveData: () => ({
    activeFall: null,
    bleConnectionState: "disconnected",
    bleError: null,
    connectBleDevice: vi.fn(),
    disconnectBleDevice: vi.fn(),
  }),
}));

describe("Settings Undo & Delayed Unpair flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateDeviceStatus.mockResolvedValue({});
    mockRemoveDevice.mockResolvedValue({});
    mockCompleteProfile.mockResolvedValue({});
    mockRefreshUser.mockResolvedValue({});
  });

  it("offers instant Undo after deactivating a wearable device", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/settings?tab=wearables"]}>
          <Settings />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Deactivate$/i }));
    const confirmDialog = screen.getByRole("dialog");
    fireEvent.click(within(confirmDialog).getByRole("button", { name: /^Deactivate$/i }));

    await waitFor(() => {
      expect(mockUpdateDeviceStatus).toHaveBeenCalledWith("TG-01", "inactive");
    });

    const undoBtn = await screen.findByRole("button", { name: /^Undo$/i });
    fireEvent.click(undoBtn);

    await waitFor(() => {
      expect(mockUpdateDeviceStatus).toHaveBeenCalledWith("TG-01", "active");
    });

    const diagToggle = screen.getByRole("button", { name: /Show Advanced Diagnostics/i });
    expect(diagToggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(diagToggle);
    expect(
      screen.getByRole("button", { name: /Hide Advanced Diagnostics/i }).getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("delays device unpair for 6 seconds and cancels safely when Undo Unpair is clicked", async () => {
    vi.useFakeTimers();
    try {
      render(
        <ThemeProvider>
          <MemoryRouter initialEntries={["/settings?tab=wearables"]}>
            <Settings />
          </MemoryRouter>
        </ThemeProvider>,
      );

      fireEvent.click(screen.getByRole("button", { name: /^Unpair$/i }));
      const holdUnpairBtn = screen.getByRole("button", { name: /Unpair Device/i });

      // Early release must NOT start delayed unpair
      fireEvent.pointerDown(holdUnpairBtn, { button: 0, pointerType: "mouse" });
      act(() => {
        vi.advanceTimersByTime(400);
      });
      fireEvent.pointerUp(holdUnpairBtn);
      expect(screen.queryByText(/Unpairing/i)).toBeNull();

      // Full 1s hold triggers delayed 6-second Undo Unpair countdown
      fireEvent.pointerDown(holdUnpairBtn, { button: 0, pointerType: "mouse" });
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.pointerUp(holdUnpairBtn);

      expect(mockRemoveDevice).not.toHaveBeenCalled();
      expect(screen.getByText(/Unpairing/i)).toBeTruthy();

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(mockRemoveDevice).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: /Undo Unpair/i }));
      expect(screen.getByText(/Unpair cancelled/i)).toBeTruthy();

      act(() => {
        vi.advanceTimersByTime(10000);
      });

      expect(mockRemoveDevice).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
