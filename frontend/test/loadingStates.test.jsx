import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ErrorMessage from "../src/components/common/ErrorMessage";
import { StatCardSkeleton, LiveMapSkeleton } from "../src/components/common/Skeleton";
import OAuthSuccess from "../src/pages/OAuthSuccess";

const mockRefreshUser = vi.fn();

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    refreshUser: mockRefreshUser,
  }),
}));

describe("Loading state checklist fixes", () => {
  beforeEach(() => {
    mockRefreshUser.mockReset();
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
    expect(screen.getByText(/Acquiring GNSS Ephemeris/i)).toBeInTheDocument();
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
});
