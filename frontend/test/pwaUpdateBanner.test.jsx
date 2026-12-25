import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import PwaUpdateBanner from "../src/components/common/PwaUpdateBanner";
import {
  SW_UPDATE_EVENT,
  clearPendingSwUpdate,
} from "../src/registerServiceWorker";

describe("PwaUpdateBanner", () => {
  beforeEach(() => {
    clearPendingSwUpdate();
  });

  it("stays hidden until a service worker update event fires, then allows dismiss", () => {
    render(<PwaUpdateBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    const postMessage = vi.fn();
    act(() => {
      window.dispatchEvent(
        new CustomEvent(SW_UPDATE_EVENT, {
          detail: { registration: { waiting: { postMessage } } },
        }),
      );
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "A new version of TrailGuard is ready.",
    );

    fireEvent.click(screen.getByRole("button", { name: /dismiss update notification/i }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sends SKIP_WAITING and waits for controllerchange before reloading", () => {
    const postMessage = vi.fn();
    const listeners = new Map();
    const originalSw = navigator.serviceWorker;
    const originalLocation = window.location;
    const reload = vi.fn();

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        addEventListener: (event, cb) => listeners.set(event, cb),
        removeEventListener: (event) => listeners.delete(event),
      },
    });
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });

    try {
      render(<PwaUpdateBanner />);
      act(() => {
        window.dispatchEvent(
          new CustomEvent(SW_UPDATE_EVENT, {
            detail: { registration: { waiting: { postMessage } } },
          }),
        );
      });

      fireEvent.click(screen.getByRole("button", { name: /^refresh$/i }));
      expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
      expect(reload).not.toHaveBeenCalled();
      expect(screen.getByRole("status")).toHaveTextContent("Applying TrailGuard update…");

      act(() => {
        listeners.get("controllerchange")?.();
      });
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, "serviceWorker", {
        configurable: true,
        value: originalSw,
      });
      Object.defineProperty(window, "location", {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
