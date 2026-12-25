import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "../src/context/ToastContext";

function ToastTrigger() {
  const { showToast } = useToast();

  return (
    <div>
      <button
        type="button"
        onClick={() =>
          showToast({
            title: "Saved",
            message: "Safety profile updated.",
            type: "success",
          })
        }
      >
        Show success
      </button>
      <button
        type="button"
        onClick={() =>
          showToast({
            message: "Device removed.",
            type: "warning",
            actionLabel: "Undo",
            onAction: () => {
              showToast({ message: "Device restored.", type: "info" });
            },
          })
        }
      >
        Show undo
      </button>
      <button
        type="button"
        onClick={() =>
          showToast({
            message: "Network timeout.",
            type: "error",
            durationMs: 0,
          })
        }
      >
        Show error
      </button>
    </div>
  );
}

describe("ToastContext", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders status toast and auto-dismisses after duration", () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /show success/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Safety profile updated.");

    act(() => {
      vi.advanceTimersByTime(5100);
    });

    expect(screen.queryByText("Safety profile updated.")).not.toBeInTheDocument();
  });

  it("runs action callback (Undo) and dismisses the originating toast", () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /show undo/i }));
    fireEvent.click(screen.getByRole("button", { name: /^undo$/i }));

    expect(screen.queryByText("Device removed.")).not.toBeInTheDocument();
    expect(screen.getByText("Device restored.")).toBeInTheDocument();
  });

  it("renders error toasts with role=alert and allows manual dismiss", () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /show error/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Network timeout.");

    fireEvent.click(screen.getByRole("button", { name: /dismiss notification/i }));
    expect(screen.queryByText("Network timeout.")).not.toBeInTheDocument();
  });
});
