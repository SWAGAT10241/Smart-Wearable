import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import ChartCard from "../src/components/charts/ChartCard";
import { useDialogFocusRestore } from "../src/hooks/useDialogFocusRestore";
import Contact from "../src/pages/Contact";
import CompleteProfile from "../src/pages/CompleteProfile";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u1", email: "hiker@trailguard.test" },
    refreshUser: vi.fn(),
  }),
}));

vi.mock("../src/context/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("../src/lib/apiClient", () => ({
  authApi: { completeProfile: vi.fn() },
}));

function DialogHost() {
  const [open, setOpen] = useState(false);
  useDialogFocusRestore(open);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open Dialog
      </button>
      {open && (
        <div role="dialog" aria-modal="true">
          <button type="button" onClick={() => setOpen(false)}>
            Close Dialog
          </button>
        </div>
      )}
    </div>
  );
}

describe("Parts 6-8 UI/UX & Accessibility Polish", () => {
  it("renders plain-language chart summary on ChartCard for populated and empty datasets", () => {
    const { rerender } = render(
      <ChartCard title="Heart Rate" points={[68, 74, 80]} unit="BPM" />,
    );
    const summaryText =
      "Heart Rate: latest 80 BPM, ranging 68 to 80 BPM (avg 74 BPM) across 3 readings.";
    expect(screen.getByRole("figure", { name: summaryText })).toBeInTheDocument();
    expect(screen.getByText(summaryText)).toBeInTheDocument();

    rerender(<ChartCard title="SpO2" points={[]} unit="%" />);
    expect(
      screen.getByText("SpO2: no readings recorded yet."),
    ).toBeInTheDocument();
  });

  it("restores focus to the triggering element when a dialog closes", () => {
    render(<DialogHost />);
    const trigger = screen.getByRole("button", { name: "Open Dialog" });
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const closeBtn = screen.getByRole("button", { name: "Close Dialog" });
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.click(closeBtn);
    expect(document.activeElement).toBe(trigger);
  });

  it("exposes semantic autoComplete hints on Contact and CompleteProfile forms", () => {
    const { unmount } = render(
      <MemoryRouter>
        <Contact />
      </MemoryRouter>,
    );
    expect(screen.getByPlaceholderText("Your name")).toHaveAttribute(
      "autocomplete",
      "name",
    );
    expect(screen.getByPlaceholderText("you@example.com")).toHaveAttribute(
      "autocomplete",
      "email",
    );
    unmount();

    render(
      <MemoryRouter>
        <CompleteProfile />
      </MemoryRouter>,
    );
    expect(screen.getByPlaceholderText("Enter phone number")).toHaveAttribute(
      "autocomplete",
      "tel",
    );
  });

  it("enforces scrollbar-gutter: stable and dark-mode optical readability in index.css", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/index.css"),
      "utf8",
    );
    expect(css).toContain("scrollbar-gutter: stable;");
    expect(css).toContain("--color-grayscale-120: oklch(0.92 0.006 240);");
    expect(css).toContain("font-weight: 380;");
    expect(css).toContain("content-visibility: auto;");
  });
});
