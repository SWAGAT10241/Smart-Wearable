import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import HoldToConfirmButton from "../src/components/common/HoldToConfirmButton";
import MobileNav from "../src/components/app/MobileNav";
import OtpCodeInput from "../src/components/settings/OtpCodeInput";

describe("Tiny Taps micro-interactions (Hold, Sliding Pill, OTP)", () => {
  it("supports keyboard Space hold on HoldToConfirmButton and ignores early keyup", () => {
    vi.useFakeTimers();
    try {
      const onConfirm = vi.fn();
      render(
        <HoldToConfirmButton onConfirm={onConfirm} holdMs={1000}>
          Hold 1s · Unpair
        </HoldToConfirmButton>,
      );

      const btn = screen.getByRole("button", { name: /Hold 1s · Unpair/i });

      // Early key release cancels hold
      fireEvent.keyDown(btn, { key: " " });
      expect(btn.getAttribute("data-holding")).toBe("true");
      act(() => vi.advanceTimersByTime(500));
      fireEvent.keyUp(btn, { key: " " });
      expect(btn.getAttribute("data-holding")).toBe("false");
      act(() => vi.advanceTimersByTime(1000));
      expect(onConfirm).not.toHaveBeenCalled();

      // Full 1000ms keyboard hold confirms exactly once
      fireEvent.keyDown(btn, { key: "Enter" });
      act(() => vi.advanceTimersByTime(1000));
      fireEvent.keyUp(btn, { key: "Enter" });
      expect(onConfirm).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("moves MobileNav sliding pill via GPU translate3d without layout distortion", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/settings"]}>
        <MobileNav />
      </MemoryRouter>,
    );

    const nav = container.querySelector("nav.tg-mobile-nav-shell");
    expect(nav).not.toBeNull();
    // Must NOT leak bare backdrop-blur-md onto non-Apple devices
    expect(nav.className).not.toContain("backdrop-blur-md");

    const thumb = container.querySelector(".tg-nav-pill-thumb");
    expect(thumb).not.toBeNull();
    expect(thumb.style.transform).toBe("translate3d(200%, 0px, 0px)");
  });

  it("strips non-digits on paste and applies shake class on invalid shakeKey", () => {
    const onChange = vi.fn();
    const { container } = render(
      <OtpCodeInput
        id="otp-test"
        value="42"
        onChange={onChange}
        ariaLabel="Test OTP"
        invalid
        shakeKey={1}
      />,
    );

    expect(container.querySelector(".animate-otp-shake")).not.toBeNull();

    const input = screen.getByLabelText("Test OTP");
    fireEvent.paste(input, {
      clipboardData: { getData: () => "98-76 54" },
    });
    expect(onChange).toHaveBeenCalledWith("987654");
  });

  it("keeps Apple-only Liquid Glass strictly scoped in index.css (Rule 19)", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/index.css"),
      "utf8",
    );

    // Base .tg-mobile-nav-shell must be solid matte (no backdrop-filter in default rule)
    const baseShellMatch = css.match(/\.tg-mobile-nav-shell\s*\{([^}]*)\}/);
    expect(baseShellMatch).not.toBeNull();
    expect(baseShellMatch[1]).not.toContain("backdrop-filter");

    // Apple-only selector and reduced-transparency fallback must exist
    expect(css).toContain('html[data-platform="apple"] .tg-mobile-nav-shell');
    expect(css).toContain("prefers-reduced-transparency: reduce");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
