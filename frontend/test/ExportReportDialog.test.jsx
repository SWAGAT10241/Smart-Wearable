import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../src/lib/reportExport", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    exportReportCsv: vi.fn(),
    exportReportPrintable: vi.fn(),
  };
});

import ExportReportDialog from "../src/components/ExportReportDialog";
import { exportReportCsv, exportReportPrintable } from "../src/lib/reportExport";

const baseProps = {
  open: true,
  onClose: vi.fn(),
  range: 24,
  onRangeChange: vi.fn(),
  loading: false,
  deviceName: "Trail Unit",
  deviceId: "TRAILGUARD-DEMO-001",
  vitals: [
    { timestamp: new Date().toISOString(), heartRate: 74, spo2: 97 },
    { timestamp: new Date().toISOString(), heartRate: 76, spo2: 98 },
  ],
  environment: [
    { timestamp: new Date().toISOString(), temperature: 22, humidity: 50, pressure: 1012 },
  ],
  trail: [
    { timestamp: new Date().toISOString(), latitude: 20.2961, longitude: 85.8245 },
  ],
  falls: [],
};

describe("ExportReportDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the range preview and data counts", () => {
    render(<ExportReportDialog {...baseProps} />);

    expect(screen.getByRole("dialog", { name: /Export History Report/i })).toBeInTheDocument();
    expect(screen.getByText(/Vitals:/)).toHaveTextContent("2");
    expect(screen.getByText(/Trail:/)).toHaveTextContent("1 waypoint");
    expect(screen.getByText(/Falls:/)).toHaveTextContent("0 events");
  });

  it("requests a new range and disables export while loading", () => {
    const onRangeChange = vi.fn();
    render(
      <ExportReportDialog {...baseProps} onRangeChange={onRangeChange} loading />,
    );

    fireEvent.click(screen.getByRole("button", { name: "1h" }));
    expect(onRangeChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole("button", { name: /Download CSV/i })).toBeDisabled();
  });

  it("exports CSV and closes the dialog", () => {
    const onClose = vi.fn();
    render(<ExportReportDialog {...baseProps} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: /Download CSV/i }));

    expect(exportReportCsv).toHaveBeenCalledTimes(1);
    const report = exportReportCsv.mock.calls[0][0];
    expect(report.meta.deviceName).toBe("Trail Unit");
    expect(report.vitals).toHaveLength(2);
    expect(onClose).toHaveBeenCalled();
  });

  it("switches to printable summary and exports print format", () => {
    render(<ExportReportDialog {...baseProps} />);

    fireEvent.click(screen.getByRole("radio", { name: /Printable summary/i }));
    fireEvent.click(screen.getByRole("button", { name: /Open printable summary/i }));

    expect(exportReportPrintable).toHaveBeenCalledTimes(1);
    expect(exportReportCsv).not.toHaveBeenCalled();
  });

  it("respects unchecked sections", () => {
    render(<ExportReportDialog {...baseProps} />);

    fireEvent.click(screen.getByRole("checkbox", { name: /Vitals/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Fall events/i }));
    fireEvent.click(screen.getByRole("button", { name: /Download CSV/i }));

    const report = exportReportCsv.mock.calls[0][0];
    expect(report.sections).toEqual(["environment", "trail"]);
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(<ExportReportDialog {...baseProps} onClose={onClose} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
