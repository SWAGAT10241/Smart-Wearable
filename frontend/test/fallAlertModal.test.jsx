import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import FallAlertModal from "../src/components/FallAlertModal";

const mockDismissFall = vi.fn();
const mockUpdateStatus = vi.fn();

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { emergencyContactName: "Basecamp Lead" },
  }),
}));

vi.mock("../src/context/LiveDataContext", () => ({
  useLiveData: () => ({
    activeFall: {
      _id: "fall-123",
      severity: "severe",
      latitude: 45.8326,
      longitude: 6.8652,
      tiltAngle: 78,
    },
    dismissFall: mockDismissFall,
  }),
}));

vi.mock("../src/lib/apiClient", () => ({
  fallsApi: {
    updateStatus: (...args) => mockUpdateStatus(...args),
  },
}));

describe("FallAlertModal UX error & busy states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows busy feedback while submitting and surfaces inline error when update fails", async () => {
    let rejectRequest;
    mockUpdateStatus.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectRequest = reject;
        }),
    );

    render(<FallAlertModal />);

    const sosBtn = screen.getByRole("button", { name: /Confirm Alert · Dispatch SOS/i });
    fireEvent.click(sosBtn);

    expect(screen.getByRole("button", { name: /Dispatching SOS\.\.\./i })).toBeTruthy();

    rejectRequest(new Error("Network offline"));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("Network offline");
    });
    expect(mockDismissFall).not.toHaveBeenCalled();
  });

  it("does not dismiss on early release and dismisses after holding 1s for false alarm", async () => {
    vi.useFakeTimers();
    try {
      mockUpdateStatus.mockResolvedValueOnce({ ok: true });

      render(<FallAlertModal />);

      const safeBtn = screen.getByRole("button", { name: /I'm Safe · False Alarm/i });

      // Early release at 300ms must drain without dismissing
      fireEvent.pointerDown(safeBtn, { button: 0, pointerType: "mouse" });
      expect(safeBtn.getAttribute("data-holding")).toBe("true");
      vi.advanceTimersByTime(300);
      fireEvent.pointerUp(safeBtn);
      expect(safeBtn.getAttribute("data-holding")).toBe("false");
      vi.advanceTimersByTime(1000);
      expect(mockUpdateStatus).not.toHaveBeenCalled();

      // Full 1000ms hold confirms false alarm
      fireEvent.pointerDown(safeBtn, { button: 0, pointerType: "mouse" });
      vi.advanceTimersByTime(1000);
      fireEvent.pointerUp(safeBtn);

      await Promise.resolve();
      await Promise.resolve();
      expect(mockUpdateStatus).toHaveBeenCalledWith("fall-123", "confirmed_false_alarm");
      expect(mockDismissFall).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
