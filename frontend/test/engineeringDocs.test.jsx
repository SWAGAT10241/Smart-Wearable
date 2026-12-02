import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EngineeringRfcSection from "../src/components/EngineeringRfcSection";
import Docs from "../src/pages/Docs";
import { ThemeProvider } from "../src/context/ThemeContext";

describe("EngineeringRfcSection", () => {
  it("renders RFC/ADR tabs, filters by domain, and links active doc to /docs", () => {
    render(
      <MemoryRouter>
        <EngineeringRfcSection isDark={true} />
      </MemoryRouter>
    );

    expect(screen.getByText(/Engineering RFCs & Architecture Decision Records/i)).toBeTruthy();
    expect(
      screen.getAllByText(/Decoupled 4-Tier \+ 4-Language Polyglot Ingestion Pipeline/i).length
    ).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("tab", { name: "Security" }));
    expect(
      screen.getAllByText(/Asymmetric Ed25519 Device Auth \+ Anti-Replay Nonce Ring/i).length
    ).toBeGreaterThanOrEqual(2);

    const docsLink = screen.getByRole("link", { name: /Open Full Engineering Docs/i });
    expect(docsLink.getAttribute("href")).toBe("/docs?doc=ADR-002");
  });
});

describe("Docs engineering RFC & ADR portal", () => {
  it("opens deep-linked ADR-001, filters by search query, and shows verified invariants", () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/docs?doc=ADR-001"]}>
          <Docs />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(
      screen.getByRole("heading", { name: /TrailGuard Engineering RFCs & Architecture Docs/i })
    ).toBeTruthy();
    expect(screen.getByText("48 Hours")).toBeTruthy();
    expect(screen.getByText("6 Hours")).toBeTruthy();
    expect(screen.getByText("7 Days")).toBeTruthy();
    expect(screen.getByText("60 Seconds")).toBeTruthy();

    // Deep-linked ADR-001 heading is active in reader
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /Local-First 7-Day Encrypted SQLite vs\. Continuous Cloud Telemetry/i,
      })
    ).toBeTruthy();

    // Verified remaining roadmap item appears
    expect(screen.getByText("H-06 / M-07")).toBeTruthy();

    // Search narrows uniquely to ADR-002
    const searchInput = screen.getByLabelText(/Search engineering RFCs and ADRs/i);
    fireEvent.change(searchInput, { target: { value: "DeviceAuthNonce" } });
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /Asymmetric Ed25519 Device Auth \+ Anti-Replay Nonce Ring/i,
      })
    ).toBeTruthy();
  });
});
