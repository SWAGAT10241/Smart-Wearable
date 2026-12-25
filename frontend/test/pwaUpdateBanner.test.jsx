import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import PwaUpdateBanner from "../src/components/common/PwaUpdateBanner";
import { SW_UPDATE_EVENT } from "../src/registerServiceWorker";

describe("PwaUpdateBanner", () => {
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
});
