import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import InstallAppButton from "../src/components/common/InstallAppButton";

const ORIGINAL_UA = navigator.userAgent;

function setUserAgent(ua) {
  Object.defineProperty(navigator, "userAgent", {
    value: ua,
    configurable: true,
  });
}

describe("InstallAppButton (PWA install prompt)", () => {
  afterEach(() => {
    setUserAgent(ORIGINAL_UA);
    vi.restoreAllMocks();
  });

  it("stays hidden when install prompt is unavailable on non-iOS", () => {
    setUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/130.0.0.0");
    const { container } = render(<InstallAppButton />);
    expect(container.firstChild).toBeNull();
  });

  it("captures beforeinstallprompt, prompts on click, and hides after acceptance", async () => {
    setUserAgent("Mozilla/5.0 (Linux; Android 14) Chrome/130.0.0.0");
    render(<InstallAppButton />);

    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const event = new Event("beforeinstallprompt", { cancelable: true });
    event.prompt = promptSpy;
    event.userChoice = Promise.resolve({ outcome: "accepted" });

    act(() => {
      window.dispatchEvent(event);
    });

    const btn = screen.getByRole("button", { name: /install app on device/i });
    expect(btn).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(btn);
    });

    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: /install app on device/i })
    ).not.toBeInTheDocument();
  });

  it("shows iOS Safari Add to Home Screen guidance toggle", () => {
    setUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1"
    );
    render(<InstallAppButton />);

    const btn = screen.getByRole("button", { name: /add to home screen/i });
    expect(btn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("note")).toHaveTextContent(/share/i);
  });
});
