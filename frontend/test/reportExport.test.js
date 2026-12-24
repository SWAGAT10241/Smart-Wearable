import { describe, it, expect } from "vitest";
import {
  buildReport,
  reportToCsv,
  reportToPrintableHtml,
  reportFileName,
} from "../src/lib/reportExport";

const NOW = new Date("2026-12-24T12:00:00.000Z");

const vitals = [
  { timestamp: "2026-12-24T11:30:00.000Z", heartRate: 72, spo2: 98 },
  { timestamp: "2026-12-24T10:00:00.000Z", heartRate: 80, spo2: 96 },
  // Outside a 1h window
  { timestamp: "2026-12-24T05:00:00.000Z", heartRate: 60, spo2: 94 },
];

const environment = [
  { timestamp: "2026-12-24T11:45:00.000Z", temperature: 21.5, humidity: 48, pressure: 1012 },
];

const trail = [
  { timestamp: "2026-12-24T11:50:00.000Z", latitude: 20.2961, longitude: 85.8245, altitude: 42 },
  { timestamp: "2026-12-24T11:00:00.000Z", latitude: 20.2965, longitude: 85.8249, altitude: 45 },
  { timestamp: "2026-12-24T11:55:00.000Z", latitude: 999, longitude: 999 },
  { timestamp: "2026-12-24T01:00:00.000Z", latitude: 20.3, longitude: 85.83 },
];

const falls = [
  {
    timestamp: "2026-12-24T11:15:00.000Z",
    severity: "severe",
    status: "sos_triggered",
    totalAcceleration: 3.4,
    tiltAngle: 78,
    latitude: 20.2962,
    longitude: 85.8246,
  },
  {
    timestamp: "2026-12-20T08:00:00.000Z",
    severity: "minor",
    status: "resolved",
    totalAcceleration: 1.2,
    tiltAngle: 30,
  },
];

describe("buildReport", () => {
  it("filters telemetry to the chosen window and sorts by timestamp", () => {
    const report = buildReport({
      deviceName: "Trail Unit",
      deviceId: "TRAILGUARD-DEMO-001",
      rangeHours: 1,
      now: NOW,
      vitals,
      environment,
      trail,
      falls,
    });

    expect(report.meta.windowStart).toBe("2026-12-24T11:00:00.000Z");
    expect(report.meta.windowEnd).toBe("2026-12-24T12:00:00.000Z");
    expect(report.meta.maskedDeviceId).toContain("•");

    expect(report.vitals.map((row) => row.timestamp)).toEqual([
      "2026-12-24T11:30:00.000Z",
    ]);
    expect(report.vitals[0].heartRate).toBe(72);

    expect(report.environment).toHaveLength(1);
    expect(report.trail.map((row) => row.latitude)).toEqual([20.2965, 20.2961]);
    expect(report.falls).toHaveLength(1);
    expect(report.falls[0].severity).toBe("severe");

    expect(report.summary.vitals.count).toBe(1);
    expect(report.summary.falls).toMatchObject({ count: 1, severe: 1, moderate: 0 });
    expect(report.summary.trail.count).toBe(2);
    expect(report.summary.trail.distanceKm).toBeGreaterThan(0);
  });

  it("computes vitals averages over the window", () => {
    const report = buildReport({
      rangeHours: 6,
      now: NOW,
      vitals,
    });

    expect(report.vitals).toHaveLength(2);
    expect(report.summary.vitals.heartRate.avg).toBe(76);
    expect(report.summary.vitals.heartRate.min).toBe(72);
    expect(report.summary.vitals.heartRate.max).toBe(80);
  });

  it("respects section selection", () => {
    const report = buildReport({
      rangeHours: 24,
      now: NOW,
      vitals,
      falls,
      sections: { vitals: true, environment: false, trail: false, falls: true },
    });

    expect(report.sections).toEqual(["vitals", "falls"]);
  });
});

describe("reportToCsv", () => {
  const report = buildReport({
    deviceName: 'Trail "A", Unit',
    deviceId: "TRAILGUARD-DEMO-001",
    rangeHours: 1,
    now: NOW,
    vitals,
    environment,
    trail,
    falls,
  });
  const csv = reportToCsv(report);

  it("starts with a UTF-8 BOM and includes every section", () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("TrailGuard Telemetry History Report");
    expect(csv).toContain("Vitals\r\nTimestamp (UTC),Heart rate (bpm),SpO2 (%)");
    expect(csv).toContain("Environment\r\n");
    expect(csv).toContain("Location Trail\r\n");
    expect(csv).toContain("Fall Events\r\n");
  });

  it("escapes quotes and neutralizes spreadsheet formulas", () => {
    expect(csv).toContain('"Trail ""A"", Unit"');

    const injected = buildReport({
      deviceName: "=cmd|' /C calc'!A0",
      rangeHours: 1,
      now: NOW,
      vitals: [],
    });
    const injectedCsv = reportToCsv(injected);
    expect(injectedCsv).toContain("Device,'=cmd|' /C calc'!A0");
  });

  it("writes the fall event row with severity and status", () => {
    expect(csv).toContain(
      "2026-12-24T11:15:00.000Z,severe,sos_triggered,3.4,78,20.296200,85.824600",
    );
  });
});

describe("reportToPrintableHtml", () => {
  it("renders a self-contained document and escapes untrusted text", () => {
    const report = buildReport({
      deviceName: "<script>alert(1)</script>",
      deviceId: "TRAILGUARD-DEMO-001",
      rangeHours: 1,
      now: NOW,
      vitals,
      environment,
      trail,
      falls,
    });

    const html = reportToPrintableHtml(report);

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Rescue Report");
    expect(html).toContain("@media print");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("2026-12-24T11:30:00.000Z");
    expect(html).toContain("severe");
  });
});

describe("reportFileName", () => {
  it("builds a sanitized timestamped filename", () => {
    const report = buildReport({
      deviceName: "Trail Unit #1",
      rangeHours: 6,
      now: NOW,
    });
    const name = reportFileName(report, "csv");

    expect(name).toMatch(/^trailguard-report_trail-unit-1_6h_\d{8}-\d{4}\.csv$/);
  });
});
