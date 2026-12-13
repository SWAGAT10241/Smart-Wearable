import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider, useTheme } from "../src/context/ThemeContext";
import Settings from "../src/pages/Settings";

vi.mock("../src/components/app/AppLayout", () => ({
  default: ({ children }) => <div data-testid="app-layout">{children}</div>,
}));

const mockUser = { username: "operator1", email: "op@trailguard.local" };
const mockAuthValue = {
  user: mockUser,
  logout: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => mockAuthValue,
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

function createMatchMediaMock(initialDark) {
  let matches = initialDark;
  const listeners = new Set();

  const mediaQuery = {
    get matches() {
      return matches;
    },
    media: "(prefers-color-scheme: dark)",
    addEventListener: (event, cb) => {
      if (event === "change") listeners.add(cb);
    },
    removeEventListener: (event, cb) => {
      if (event === "change") listeners.delete(cb);
    },
  };

  const mock = vi.fn(() => mediaQuery);
  const triggerChange = (nextDark) => {
    matches = nextDark;
    listeners.forEach((cb) => cb({ matches: nextDark, media: mediaQuery.media }));
  };

  return { mock, triggerChange };
}

function ThemeProbe() {
  const { theme, resolvedTheme, systemTheme, isDark, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <span data-testid="system">{systemTheme}</span>
      <span data-testid="isDark">{String(isDark)}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle
      </button>
    </div>
  );
}

describe("System default theme support", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
  });

  it("defaults to system mode and updates reactively on OS prefers-color-scheme changes", () => {
    const { mock, triggerChange } = createMatchMediaMock(false);
    vi.stubGlobal("matchMedia", mock);

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("light");
    expect(screen.getByTestId("system").textContent).toBe("light");
    expect(screen.getByTestId("isDark").textContent).toBe("false");
    expect(document.documentElement.classList.contains("light")).toBe(true);

    act(() => {
      triggerChange(true);
    });

    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(screen.getByTestId("system").textContent).toBe("dark");
    expect(screen.getByTestId("isDark").textContent).toBe("true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(screen.getByTestId("isDark").textContent).toBe("false");

    vi.unstubAllGlobals();
  });

  it("renders Light Mode, Dark Mode, and System options in Settings and follows OS when System is chosen", () => {
    const { mock, triggerChange } = createMatchMediaMock(true);
    vi.stubGlobal("matchMedia", mock);
    localStorage.setItem("theme", "light");

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/settings?tab=preferences"]}>
          <Settings />
        </MemoryRouter>
      </ThemeProvider>
    );

    const lightBtn = screen.getByRole("button", { name: /Light Mode/i });
    const darkBtn = screen.getByRole("button", { name: /Dark Mode/i });
    const systemBtn = screen.getByRole("button", { name: /System/i });

    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
    expect(darkBtn.getAttribute("aria-pressed")).toBe("false");
    expect(systemBtn.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.classList.contains("light")).toBe(true);

    fireEvent.click(systemBtn);
    expect(localStorage.getItem("theme")).toBe("system");
    expect(systemBtn.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByText(/Matches OS \(Dark\)/i)).toBeTruthy();

    act(() => {
      triggerChange(false);
    });

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(screen.getByText(/Matches OS \(Light\)/i)).toBeTruthy();

    fireEvent.click(darkBtn);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    vi.unstubAllGlobals();
  });
});
