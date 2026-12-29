import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Sidebar from "../src/components/Sidebar";
import DashboardHeader from "../src/components/dashboard/DashboardHeader";
import Landing from "../src/pages/Landing";
import Compliance from "../src/pages/Compliance";
import ProtectedRoute from "../src/components/ProtectedRoute";
import NotificationBell from "../src/components/app/NotificationBell";
import Register from "../src/pages/Register";
import { ThemeProvider } from "../src/context/ThemeContext";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    loading: true,
    logout: () => {},
  }),
}));

vi.mock("../src/context/DeviceContext", () => ({
  useDevices: () => ({
    selectedDevice: { deviceId: "TRAILGUARD-DEMO-001", deviceName: "TrailGuard Alpha" },
    selectedDeviceId: "TRAILGUARD-DEMO-001",
  }),
}));

describe("UI/UX bug fixes & dead-feature cleanup", () => {
  it("opens only a single global SearchModal when Cmd+K or header button is pressed", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Sidebar />
          <DashboardHeader selectedDevice={null} lastSeen={null} notifications={[]} />
        </MemoryRouter>
      </ThemeProvider>
    );

    // No hardcoded fake persona or fake 94% battery fallback in Sidebar
    expect(screen.queryByText("rahul_hikes")).toBeNull();
    expect(screen.queryByText("rahul@example.com")).toBeNull();
    expect(screen.queryByText("94%")).toBeNull();
    expect(screen.queryByText("Operator")).toBeNull();
    expect(screen.getAllByText("--").length).toBeGreaterThanOrEqual(1);

    // Pressing Ctrl/Cmd+K mounts exactly 1 dialog (never 2)
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    expect(screen.getAllByRole("dialog").length).toBe(1);

    // Close via Escape, then click DashboardHeader search button
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByTitle(/Search incidents, actions, navigation/i));
    expect(screen.getAllByRole("dialog").length).toBe(1);
    expect(screen.getByText("Settings & Safety")).toBeTruthy();

    const searchInput = screen.getByPlaceholderText(/Search pages, wearables, or actions/i);
    fireEvent.change(searchInput, { target: { value: "wearables" } });
    await waitFor(() => {
      expect(screen.getByText("Pair or Manage Wearables")).toBeTruthy();
      expect(screen.queryByText("About TrailGuard")).toBeNull();
    });

    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^Actions$/i }));
    const dialog = screen.getByRole("dialog");
    await waitFor(() => {
      expect(within(dialog).getByText("Start Guided Control Tour")).toBeTruthy();
      expect(within(dialog).queryByText("Incident History")).toBeNull();
    });
  });

  it("navigates directly to /register from Landing CTA without blocking overlay", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Landing />
        </MemoryRouter>
      </ThemeProvider>
    );

    const ctaLink = screen.getByRole("link", { name: /Create Operator Account/i });
    expect(ctaLink.getAttribute("href")).toBe("/register");
    expect(screen.queryByText(/TRANSFERRING TO SECURE ACCOUNT REGISTRATION/i)).toBeNull();
    expect(screen.getByText("> 3.0g")).toBeTruthy();
    expect(screen.getByText("7-Day")).toBeTruthy();
  });

  it("enforces required emergencyContactPhone and minLength=6 password on Register", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Register />
        </MemoryRouter>
      </ThemeProvider>
    );

    const passwordInput = screen.getByPlaceholderText("••••••••");
    expect(passwordInput.getAttribute("minLength")).toBe("6");

    fireEvent.change(screen.getByLabelText(/Username/i), {
      target: { name: "username", value: "trailblazer" },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { name: "email", value: "alex@mail.com" },
    });
    fireEvent.change(passwordInput, {
      target: { name: "password", value: "Secret123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continue to Emergency Profile/i }));

    const emergencyPhoneInput = screen.getByPlaceholderText(/Emergency contact number/i);
    expect(emergencyPhoneInput.hasAttribute("required")).toBe(true);
  });

  it("renders public info pages cleanly in light mode with home navigation", () => {
    localStorage.setItem("theme", "light");
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Compliance />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("heading", { name: /Radio and safety marks/i })).toBeTruthy();
    localStorage.removeItem("theme");
  });

  it("renders LoadingSpinner inside ProtectedRoute while auth session is loading", () => {
    render(
      <MemoryRouter>
        <ProtectedRoute />
      </MemoryRouter>
    );

    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Loading…")).toBeTruthy();
  });

  it("closes NotificationBell on Escape and outside pointerdown, and links alerts to /history", () => {
    render(
      <MemoryRouter>
        <div>
          <NotificationBell
            notifications={[
              {
                id: "n-1",
                title: "severe fall detected",
                message: "Check rider coordinates",
                time: "10:15 AM",
              },
            ]}
          />
          <button type="button">Outside Target</button>
        </div>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /Notifications/i }));
    const region = screen.getByRole("region", { name: /Recent alert notifications/i });
    expect(region).toBeTruthy();
    expect(screen.getByRole("link", { name: /severe fall detected/i }).getAttribute("href")).toBe("/history");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("region", { name: /Recent alert notifications/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Notifications/i }));
    expect(screen.getByRole("region", { name: /Recent alert notifications/i })).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole("button", { name: /Outside Target/i }));
    expect(screen.queryByRole("region", { name: /Recent alert notifications/i })).toBeNull();
  });
});
