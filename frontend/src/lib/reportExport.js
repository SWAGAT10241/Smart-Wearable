import { maskDeviceId } from "../utils/masking";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export const REPORT_SECTIONS = [
  {
    id: "vitals",
    label: "Vitals",
    description: "Heart rate and blood oxygen readings",
  },
  {
    id: "environment",
    label: "Environment",
    description: "Temperature, humidity and pressure",
  },
  {
    id: "trail",
    label: "Location trail",
    description: "Recorded GPS waypoints",
  },
  {
    id: "falls",
    label: "Fall events",
    description: "Fall detections with impact, severity and status",
  },
];

// ------------------------------------------------------------
// NORMALIZATION HELPERS
// ------------------------------------------------------------

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toTimestampMs(value) {
  if (!value) return null;
  const date = new Date(value);
  const ms = date.getTime();
  return Number.isNaN(ms) ? null : ms;
}

function sortByTimestamp(rows) {
  return [...rows].sort((a, b) => a._ms - b._ms);
}

function normalizeRows(rows, mapper, startMs, endMs) {
  if (!Array.isArray(rows)) return [];

  const normalized = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;

    const ms = toTimestampMs(row.timestamp || row.createdAt || row.recordedAt);
    if (ms === null) continue;
    if (ms < startMs || ms > endMs) continue;

    const mapped = mapper(row);
    mapped._ms = ms;
    mapped.timestamp = new Date(ms).toISOString();
    normalized.push(mapped);
  }

  return sortByTimestamp(normalized).map(({ _ms, ...rest }) => rest);
}

function toValidLatitude(value) {
  const num = toFiniteNumber(value);
  return num !== null && num >= -90 && num <= 90 ? num : null;
}

function toValidLongitude(value) {
  const num = toFiniteNumber(value);
  return num !== null && num >= -180 && num <= 180 ? num : null;
}

function computeStats(values) {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) return { min: null, max: null, avg: null };

  const sum = finite.reduce((total, value) => total + value, 0);
  return {
    min: Math.min(...finite),
    max: Math.max(...finite),
    avg: sum / finite.length,
  };
}

function haversineKm(a, b) {
  const earthRadiusKm = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

function computeTrailDistanceKm(trail) {
  if (trail.length < 2) return 0;

  let total = 0;
  for (let i = 1; i < trail.length; i += 1) {
    const prev = trail[i - 1];
    const curr = trail[i];
    if (
      prev.latitude === null ||
      prev.longitude === null ||
      curr.latitude === null ||
      curr.longitude === null
    ) {
      continue;
    }
    total += haversineKm(prev, curr);
  }
  return total;
}

// ------------------------------------------------------------
// REPORT BUILDING
// ------------------------------------------------------------

export function selectedSectionIds(sections) {
  if (!sections) return REPORT_SECTIONS.map((section) => section.id);
  return REPORT_SECTIONS.map((section) => section.id).filter(
    (id) => sections[id] !== false,
  );
}

/**
 * Builds a normalized, time-windowed report from loaded history telemetry.
 *
 * @param {object} params
 * @param {string} [params.deviceName]
 * @param {string} [params.deviceId]
 * @param {number} params.rangeHours
 * @param {Date|number|string} [params.now]
 * @param {Array} [params.vitals]
 * @param {Array} [params.environment]
 * @param {Array} [params.trail]
 * @param {Array} [params.falls]
 * @param {Record<string, boolean>} [params.sections]
 */
export function buildReport({
  deviceName,
  deviceId,
  rangeHours,
  now = new Date(),
  vitals = [],
  environment = [],
  trail = [],
  falls = [],
  sections,
} = {}) {
  const endDate = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(endDate.getTime())) {
    throw new Error("Invalid report end time");
  }

  const hours = Math.max(1, Number(rangeHours) || 24);
  const endMs = endDate.getTime();
  const startMs = endMs - hours * MS_PER_HOUR;
  const included = selectedSectionIds(sections);

  const reportVitals = normalizeRows(
    vitals,
    (row) => ({
      heartRate: toFiniteNumber(row.heartRate),
      spo2: toFiniteNumber(row.spo2),
    }),
    startMs,
    endMs,
  );

  const reportEnvironment = normalizeRows(
    environment,
    (row) => ({
      temperature: toFiniteNumber(row.temperature),
      humidity: toFiniteNumber(row.humidity),
      pressure: toFiniteNumber(row.pressure),
    }),
    startMs,
    endMs,
  );

  const reportTrail = normalizeRows(
    trail,
    (row) => ({
      latitude: toValidLatitude(row.latitude),
      longitude: toValidLongitude(row.longitude),
      altitude: toFiniteNumber(row.altitude),
      satellites: toFiniteNumber(row.satellites),
    }),
    startMs,
    endMs,
  ).filter(
    (point) => point.latitude !== null && point.longitude !== null,
  );

  const reportFalls = normalizeRows(
    falls,
    (row) => ({
      severity: String(row.severity || "moderate").toLowerCase(),
      status: String(row.status || "detected"),
      totalAcceleration: toFiniteNumber(row.totalAcceleration),
      tiltAngle: toFiniteNumber(row.tiltAngle),
      latitude: toValidLatitude(row.latitude),
      longitude: toValidLongitude(row.longitude),
      accelX: toFiniteNumber(row.accelX),
      accelY: toFiniteNumber(row.accelY),
      accelZ: toFiniteNumber(row.accelZ),
    }),
    startMs,
    endMs,
  );

  const fallCounts = { severe: 0, moderate: 0, minor: 0 };
  for (const fall of reportFalls) {
    if (fallCounts[fall.severity] !== undefined) fallCounts[fall.severity] += 1;
    else fallCounts.moderate += 1;
  }

  const maskedDeviceId = maskDeviceId(deviceId || "");

  return {
    meta: {
      deviceName: deviceName || "TrailGuard Wearable",
      deviceId: deviceId || "",
      maskedDeviceId,
      rangeHours: hours,
      windowStart: new Date(startMs).toISOString(),
      windowEnd: new Date(endMs).toISOString(),
      generatedAt: new Date().toISOString(),
    },
    sections: included,
    vitals: reportVitals,
    environment: reportEnvironment,
    trail: reportTrail,
    falls: reportFalls,
    summary: {
      vitals: {
        count: reportVitals.length,
        heartRate: computeStats(reportVitals.map((row) => row.heartRate)),
        spo2: computeStats(reportVitals.map((row) => row.spo2)),
      },
      environment: {
        count: reportEnvironment.length,
        temperature: computeStats(reportEnvironment.map((row) => row.temperature)),
        humidity: computeStats(reportEnvironment.map((row) => row.humidity)),
        pressure: computeStats(reportEnvironment.map((row) => row.pressure)),
      },
      trail: {
        count: reportTrail.length,
        distanceKm: computeTrailDistanceKm(reportTrail),
      },
      falls: {
        count: reportFalls.length,
        ...fallCounts,
      },
    },
  };
}

// ------------------------------------------------------------
// FORMATTING
// ------------------------------------------------------------

function formatNumber(value, digits = 1) {
  if (!Number.isFinite(value)) return "";
  return Number(value).toFixed(digits);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function csvCell(value) {
  if (value === null || value === undefined) return "";

  let text;
  if (typeof value === "number") {
    text = Number.isFinite(value) ? String(value) : "";
  } else {
    text = String(value);
  }

  // Neutralize spreadsheet formula injection for untrusted text cells.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || "";
  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ------------------------------------------------------------
// CSV EXPORT
// ------------------------------------------------------------

export function reportToCsv(report) {
  const lines = [];
  const addRow = (...cells) => lines.push(cells.map(csvCell).join(","));
  const addBlank = () => lines.push("");
  const addSection = (title, columns, rows, emptyMessage = "No records in this window") => {
    addBlank();
    addRow(title);
    addRow(...columns);
    if (rows.length === 0) {
      addRow(emptyMessage);
      return;
    }
    rows.forEach((row) => addRow(...row));
  };

  const { meta, summary, sections } = report;

  addRow("TrailGuard Telemetry History Report");
  addRow("Device", meta.deviceName);
  addRow("Device ID", meta.maskedDeviceId);
  addRow("Time range", `Last ${meta.rangeHours} hours`);
  addRow("Window start (UTC)", meta.windowStart);
  addRow("Window end (UTC)", meta.windowEnd);
  addRow("Generated at (UTC)", meta.generatedAt);
  addBlank();

  addRow("Summary");
  addRow("Vitals readings", summary.vitals.count);
  addRow("Heart rate avg (bpm)", formatNumber(summary.vitals.heartRate.avg));
  addRow("Heart rate range (bpm)", summary.vitals.heartRate.min !== null
    ? `${formatNumber(summary.vitals.heartRate.min)} - ${formatNumber(summary.vitals.heartRate.max)}`
    : "");
  addRow("SpO2 avg (%)", formatNumber(summary.vitals.spo2.avg));
  addRow("Environment readings", summary.environment.count);
  addRow("Location waypoints", summary.trail.count);
  addRow("Trail distance (km)", formatNumber(summary.trail.distanceKm, 2));
  addRow("Fall events", summary.falls.count);
  addRow("Severe falls", summary.falls.severe);
  addRow("Moderate falls", summary.falls.moderate);
  addRow("Minor falls", summary.falls.minor);

  if (sections.includes("vitals")) {
    addSection(
      "Vitals",
      ["Timestamp (UTC)", "Heart rate (bpm)", "SpO2 (%)"],
      report.vitals.map((row) => [
        row.timestamp,
        formatNumber(row.heartRate, 0),
        formatNumber(row.spo2, 0),
      ]),
    );
  }

  if (sections.includes("environment")) {
    addSection(
      "Environment",
      ["Timestamp (UTC)", "Temperature (C)", "Humidity (%)", "Pressure (hPa)"],
      report.environment.map((row) => [
        row.timestamp,
        formatNumber(row.temperature),
        formatNumber(row.humidity),
        formatNumber(row.pressure),
      ]),
    );
  }

  if (sections.includes("trail")) {
    addSection(
      "Location Trail",
      ["Point", "Timestamp (UTC)", "Latitude", "Longitude", "Altitude (m)", "Satellites"],
      report.trail.map((row, index) => [
        index + 1,
        row.timestamp,
        formatNumber(row.latitude, 6),
        formatNumber(row.longitude, 6),
        formatNumber(row.altitude),
        formatNumber(row.satellites, 0),
      ]),
    );
  }

  if (sections.includes("falls")) {
    addSection(
      "Fall Events",
      [
        "Timestamp (UTC)",
        "Severity",
        "Status",
        "Impact (g)",
        "Tilt angle (deg)",
        "Latitude",
        "Longitude",
        "Accel X",
        "Accel Y",
        "Accel Z",
      ],
      report.falls.map((row) => [
        row.timestamp,
        row.severity,
        row.status,
        formatNumber(row.totalAcceleration),
        formatNumber(row.tiltAngle, 0),
        formatNumber(row.latitude, 6),
        formatNumber(row.longitude, 6),
        formatNumber(row.accelX, 2),
        formatNumber(row.accelY, 2),
        formatNumber(row.accelZ, 2),
      ]),
    );
  }

  // UTF-8 BOM keeps accented headers readable in spreadsheet apps.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

// ------------------------------------------------------------
// PRINTABLE SUMMARY (SELF-CONTAINED HTML)
// ------------------------------------------------------------

function renderTable(columns, rows, emptyMessage = "No records in this window.") {
  const head = columns.map((col) => `<th scope="col">${escapeHtml(col)}</th>`).join("");

  if (rows.length === 0) {
    return `<table><thead><tr>${head}</tr></thead><tbody><tr><td class="empty" colspan="${columns.length}">${escapeHtml(emptyMessage)}</td></tr></tbody></table>`;
  }

  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("");

  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function statCard(label, value, detail) {
  return `<div class="stat">
    <div class="stat-label">${escapeHtml(label)}</div>
    <div class="stat-value">${escapeHtml(value)}</div>
    ${detail ? `<div class="stat-detail">${escapeHtml(detail)}</div>` : ""}
  </div>`;
}

export function reportToPrintableHtml(report) {
  const { meta, summary, sections } = report;

  const statCards = [];
  if (sections.includes("vitals")) {
    statCards.push(
      statCard(
        "Heart rate",
        summary.vitals.heartRate.avg !== null
          ? `${formatNumber(summary.vitals.heartRate.avg, 0)} bpm avg`
          : "No data",
        summary.vitals.heartRate.min !== null
          ? `${formatNumber(summary.vitals.heartRate.min, 0)}–${formatNumber(summary.vitals.heartRate.max, 0)} bpm · ${summary.vitals.count} readings`
          : `${summary.vitals.count} readings`,
      ),
      statCard(
        "Blood oxygen",
        summary.vitals.spo2.avg !== null
          ? `${formatNumber(summary.vitals.spo2.avg, 0)}% avg`
          : "No data",
        summary.vitals.spo2.min !== null
          ? `${formatNumber(summary.vitals.spo2.min, 0)}–${formatNumber(summary.vitals.spo2.max, 0)}% SpO₂`
          : "SpO₂ readings",
      ),
    );
  }
  if (sections.includes("environment")) {
    statCards.push(
      statCard(
        "Environment",
        summary.environment.temperature.avg !== null
          ? `${formatNumber(summary.environment.temperature.avg)} °C avg`
          : "No data",
        summary.environment.count > 0
          ? `Humidity ${formatNumber(summary.environment.humidity.avg, 0)}% · Pressure ${formatNumber(summary.environment.pressure.avg, 0)} hPa`
          : "No environment readings",
      ),
    );
  }
  if (sections.includes("trail")) {
    statCards.push(
      statCard(
        "Location trail",
        `${formatNumber(summary.trail.distanceKm, 2)} km`,
        `${summary.trail.count} waypoint${summary.trail.count === 1 ? "" : "s"} recorded`,
      ),
    );
  }
  if (sections.includes("falls")) {
    statCards.push(
      statCard(
        "Fall events",
        String(summary.falls.count),
        summary.falls.count > 0
          ? `${summary.falls.severe} severe · ${summary.falls.moderate} moderate · ${summary.falls.minor} minor`
          : "No falls detected in this window",
      ),
    );
  }

  const parts = [];

  if (sections.includes("vitals")) {
    parts.push(`<section class="block">
      <h2>Vitals</h2>
      ${renderTable(
        ["Timestamp (UTC)", "Heart rate (bpm)", "SpO₂ (%)"],
        report.vitals.map((row) => [
          row.timestamp,
          formatNumber(row.heartRate, 0),
          formatNumber(row.spo2, 0),
        ]),
      )}
    </section>`);
  }

  if (sections.includes("environment")) {
    parts.push(`<section class="block">
      <h2>Environment</h2>
      ${renderTable(
        ["Timestamp (UTC)", "Temperature (°C)", "Humidity (%)", "Pressure (hPa)"],
        report.environment.map((row) => [
          row.timestamp,
          formatNumber(row.temperature),
          formatNumber(row.humidity),
          formatNumber(row.pressure),
        ]),
      )}
    </section>`);
  }

  if (sections.includes("trail")) {
    parts.push(`<section class="block">
      <h2>Location trail</h2>
      ${renderTable(
        ["#", "Timestamp (UTC)", "Latitude", "Longitude", "Altitude (m)", "Satellites"],
        report.trail.map((row, index) => [
          String(index + 1),
          row.timestamp,
          formatNumber(row.latitude, 6),
          formatNumber(row.longitude, 6),
          formatNumber(row.altitude),
          formatNumber(row.satellites, 0),
        ]),
      )}
    </section>`);
  }

  if (sections.includes("falls")) {
    parts.push(`<section class="block">
      <h2>Fall events</h2>
      ${renderTable(
        [
          "Timestamp (UTC)",
          "Severity",
          "Status",
          "Impact (g)",
          "Tilt (°)",
          "Latitude",
          "Longitude",
        ],
        report.falls.map((row) => [
          row.timestamp,
          row.severity,
          row.status,
          formatNumber(row.totalAcceleration),
          formatNumber(row.tiltAngle, 0),
          formatNumber(row.latitude, 6),
          formatNumber(row.longitude, 6),
        ]),
        "No fall events in this window.",
      )}
    </section>`);
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TrailGuard Report — ${escapeHtml(meta.deviceName)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    color: #0f172a;
    background: #ffffff;
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
    font-size: 12px;
    line-height: 1.5;
  }
  .report { max-width: 900px; margin: 0 auto; }
  .report-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 14px;
    border-bottom: 2px solid #0e7c6f;
  }
  .eyebrow {
    margin: 0 0 2px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #0e7c6f;
  }
  h1 { margin: 0; font-size: 24px; line-height: 1.2; }
  .sub { margin: 4px 0 0; color: #475569; font-size: 12px; }
  .meta { margin: 0; display: grid; gap: 3px; font-size: 11px; text-align: right; }
  .meta div { display: flex; gap: 6px; justify-content: flex-end; }
  .meta dt { color: #64748b; }
  .meta dd { margin: 0; font-weight: 600; }
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 10px;
    margin: 16px 0 20px;
  }
  .stat {
    border: 1px solid #dbe3e2;
    border-left: 3px solid #0e7c6f;
    border-radius: 6px;
    padding: 9px 11px;
    break-inside: avoid;
  }
  .stat-label {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #64748b;
  }
  .stat-value { margin-top: 2px; font-size: 16px; font-weight: 700; }
  .stat-detail { margin-top: 2px; font-size: 10px; color: #475569; }
  .block { margin-bottom: 18px; }
  h2 {
    margin: 0 0 6px;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0e7c6f;
  }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  th {
    text-align: left;
    padding: 5px 6px;
    background: #f1f5f4;
    border-bottom: 1px solid #cbd5d1;
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #475569;
  }
  td {
    padding: 4px 6px;
    border-bottom: 1px solid #e5ebe9;
    font-variant-numeric: tabular-nums;
  }
  tr { break-inside: avoid; }
  td.empty { padding: 10px 6px; text-align: center; color: #64748b; font-style: italic; }
  .report-foot {
    margin-top: 18px;
    padding-top: 10px;
    border-top: 1px solid #dbe3e2;
    font-size: 10px;
    color: #64748b;
  }
  @media print {
    body { padding: 0; }
  }
</style>
</head>
<body>
<main class="report">
  <header class="report-head">
    <div>
      <p class="eyebrow">TrailGuard · Telemetry History</p>
      <h1>Rescue Report</h1>
      <p class="sub">Vitals, location trail and fall events</p>
    </div>
    <dl class="meta">
      <div><dt>Device</dt><dd>${escapeHtml(meta.deviceName)}</dd></div>
      <div><dt>Device ID</dt><dd>${escapeHtml(meta.maskedDeviceId)}</dd></div>
      <div><dt>Window</dt><dd>Last ${escapeHtml(meta.rangeHours)} hours</dd></div>
      <div><dt>From</dt><dd>${escapeHtml(formatDateTime(meta.windowStart))}</dd></div>
      <div><dt>To</dt><dd>${escapeHtml(formatDateTime(meta.windowEnd))}</dd></div>
    </dl>
  </header>

  <section class="stats">${statCards.join("")}</section>

  ${parts.join("\n")}

  <footer class="report-foot">
    Generated ${escapeHtml(formatDateTime(meta.generatedAt))} · Window ${escapeHtml(meta.windowStart)} to ${escapeHtml(meta.windowEnd)} (UTC).
    Contains sensitive health and location data — handle as confidential.
  </footer>
</main>
</body>
</html>`;
}

// ------------------------------------------------------------
// FILE NAMING + DELIVERY
// ------------------------------------------------------------

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

function fileStamp(date) {
  const pad = (num) => String(num).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "-",
    pad(date.getHours()),
    pad(date.getMinutes()),
  ].join("");
}

export function reportFileName(report, extension) {
  const deviceSlug = slugify(report.meta.deviceName) || "device";
  const endDate = new Date(report.meta.windowEnd);
  const stamp = fileStamp(endDate);
  return `trailguard-report_${deviceSlug}_${report.meta.rangeHours}h_${stamp}.${extension}`;
}

export function downloadFile(filename, content, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PRINT_FRAME_ID = "trailguard-report-print-frame";

/**
 * Prints a self-contained HTML document through a hidden iframe so the app
 * chrome is never included and popup blockers are avoided.
 */
export function printHtmlDocument(html) {
  if (typeof document === "undefined") return false;

  const existing = document.getElementById(PRINT_FRAME_ID);
  if (existing) existing.remove();

  const frame = document.createElement("iframe");
  frame.id = PRINT_FRAME_ID;
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("tabindex", "-1");
  frame.title = "Printable TrailGuard report";
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";

  document.body.appendChild(frame);

  const frameWindow = frame.contentWindow;
  const frameDocument = frameWindow?.document;

  if (!frameWindow || !frameDocument) {
    frame.remove();
    return false;
  }

  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();

  const triggerPrint = () => {
    try {
      frameWindow.focus();
      frameWindow.print();
    } catch (err) {
      console.error("Failed to open print dialog for report:", err);
    }
  };

  if (frameDocument.readyState === "complete") {
    setTimeout(triggerPrint, 60);
  } else {
    frame.addEventListener("load", () => setTimeout(triggerPrint, 60), { once: true });
  }

  return true;
}

export function exportReportCsv(report) {
  const filename = reportFileName(report, "csv");
  downloadFile(filename, reportToCsv(report), "text/csv;charset=utf-8");
  return { mode: "csv", filename };
}

export function exportReportPrintable(report) {
  const html = reportToPrintableHtml(report);
  const printed = printHtmlDocument(html);
  if (printed) {
    return { mode: "print", filename: reportFileName(report, "html") };
  }

  const filename = reportFileName(report, "html");
  downloadFile(filename, html, "text/html;charset=utf-8");
  return { mode: "html-download", filename };
}
