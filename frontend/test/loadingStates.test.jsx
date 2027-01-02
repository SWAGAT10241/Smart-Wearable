import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ErrorMessage from "../src/components/common/ErrorMessage";
import { StatCardSkeleton, LiveMapSkeleton } from "../src/components/common/Skeleton";
import OAuthSuccess from "../src/pages/OAuthSuccess";
import CompleteProfile from "../src/pages/CompleteProfile";
import PairDevicePanel from "../src/components/PairDevicePanel";

const mockRefreshUser = vi.fn();
const mockCompleteProfile = vi.fn();

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    refreshUser: mockRefreshUser,
    completeProfile: mockCompleteProfile,
  }),
}));

describe("Loading state & UX laws checklist fixes", () => {
  beforeEach(() => {
    mockRefreshUser.mockReset();
    mockCompleteProfile.mockReset();
  });

  it("renders ErrorMessage with accessible alert role, retry action, and busy label", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <ErrorMessage
        title="Telemetry sync unavailable"
        message="Network timeout"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Telemetry sync unavailable")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /Retry/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <ErrorMessage
        title="Telemetry sync unavailable"
        message="Network timeout"
        onRetry={onRetry}
        retrying
      />,
    );
    expect(screen.getByRole("button", { name: /Retrying\.\.\./i })).toBeDisabled();
  });

  it("renders StatCardSkeleton with recessed trace placeholder and LiveMapSkeleton without animate-ping", () => {
    const { container: statContainer } = render(<StatCardSkeleton />);
    expect(statContainer.querySelector(".h-\\[86px\\]")).not.toBeNull();

    const { container: mapContainer } = render(<LiveMapSkeleton />);
    expect(mapContainer.querySelector(".animate-ping")).toBeNull();
    expect(mapContainer.querySelector(".animate-pulse")).toBeNull();
    expect(screen.getByText(/Loading GPS map/i)).toBeInTheDocument();
  });

  it("shows stepped progress and failure recovery in OAuthSuccess when verification fails", async () => {
    mockRefreshUser.mockRejectedValueOnce(new Error("OAuth profile timeout"));

    render(
      <MemoryRouter initialEntries={["/oauth-success?token=test-jwt"]}>
        <OAuthSuccess />
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Google sign-in interrupted")).toBeInTheDocument();
    expect(screen.getByText("OAuth profile timeout")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Return to Sign In/i })).toBeInTheDocument();
  });

  it("tracks Goal-Gradient progress and renders Peak-End confirmation in CompleteProfile and PairDevicePanel", async () => {
    mockCompleteProfile.mockResolvedValueOnce({ ok: true });

    render(
      <MemoryRouter>
        <CompleteProfile />
        <PairDevicePanel />
      </MemoryRouter>,
    );

    expect(screen.getByText("0/5 ready (0%)")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Enter phone number"), {
      target: { value: "+919876543210" },
    });
    fireEvent.change(screen.getByPlaceholderText("175"), {
      target: { value: "175" },
    });
    fireEvent.change(screen.getByPlaceholderText("70"), {
      target: { value: "70" },
    });
    fireEvent.change(screen.getByPlaceholderText("Priya Nair"), {
      target: { value: "Priya Nair" },
    });
    fireEvent.change(screen.getByPlaceholderText("Emergency contact number"), {
      target: { value: "+919876500000" },
    });

    expect(screen.getByText("5/5 ready (100%)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Complete profile & continue/i }));
    expect(await screen.findByText("Safety profile armed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Open Live Dashboard/i })).toBeInTheDocument();
  });
});
