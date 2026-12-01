const crypto = require("crypto");
const HistoryShareRequest = require("../models/HistoryShareRequest");
const AuditLog = require("../models/AuditLog");
const Device = require("../models/Device");
const socketManager = require("../realtime/socketManager");
const AppError = require("../utils/appError");
const { parseHistoryWindow } = require("../utils/historyWindow");

const MAX_SHARED_READINGS = 200;
const REQUEST_TTL_MS = 24 * 60 * 60 * 1000;

async function recordFailClosedAudit({
  actorId,
  actorRole,
  targetResource,
  metadata,
  requestMeta = {},
}) {
  try {
    return await AuditLog.create({
      actorId,
      actorRole: actorRole || "citizen",
      action: "HISTORICAL_VITALS_REQUESTED",
      targetResource,
      metadata: metadata || {},
      ipAddress: requestMeta.ipAddress || "",
      userAgent: requestMeta.userAgent || "",
      timestamp: new Date(),
    });
  } catch (err) {
    throw new AppError(
      "Security audit logging failed; operation aborted",
      500,
      "AUDIT_FAILURE",
    );
  }
}

function sanitizeTelemetrySlice(rawPayload = {}, windowStart, windowEnd) {
  const startMs = new Date(windowStart).getTime();
  const endMs = new Date(windowEnd).getTime();

  const inWindow = (item) => {
    if (!item || typeof item !== "object" || !item.timestamp) return false;
    const ts = new Date(item.timestamp).getTime();
    return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
  };

  const vitals = (Array.isArray(rawPayload.vitals) ? rawPayload.vitals : [])
    .filter(inWindow)
    .slice(-MAX_SHARED_READINGS)
    .map((v) => ({
      heartRate: v.heartRate != null ? Number(v.heartRate) : undefined,
      spo2: v.spo2 != null ? Number(v.spo2) : undefined,
      timestamp: new Date(v.timestamp).toISOString(),
    }));

  const environment = (
    Array.isArray(rawPayload.environment) ? rawPayload.environment : []
  )
    .filter(inWindow)
    .slice(-MAX_SHARED_READINGS)
    .map((e) => ({
      temperature: e.temperature != null ? Number(e.temperature) : undefined,
      humidity: e.humidity != null ? Number(e.humidity) : undefined,
      pressure: e.pressure != null ? Number(e.pressure) : undefined,
      timestamp: new Date(e.timestamp).toISOString(),
    }));

  const locations = (
    Array.isArray(rawPayload.locations) ? rawPayload.locations : []
  )
    .filter(inWindow)
    .slice(-MAX_SHARED_READINGS)
    .map((l) => ({
      latitude: l.latitude != null ? Number(l.latitude) : undefined,
      longitude: l.longitude != null ? Number(l.longitude) : undefined,
      timestamp: new Date(l.timestamp).toISOString(),
    }));

  return { vitals, environment, locations };
}

function summarizeRequest(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const payload = obj.payload || {};
  return {
    requestId: obj.requestId,
    deviceId: obj.deviceId,
    targetUserId: obj.targetUserId,
    requestedByUserId: obj.requestedByUserId,
    requestedByRole: obj.requestedByRole,
    windowStart: obj.windowStart,
    windowEnd: obj.windowEnd,
    reason: obj.reason,
    status: obj.status,
    respondedAt: obj.respondedAt,
    expiresAt: obj.expiresAt,
    createdAt: obj.createdAt,
    counts: {
      vitals: Array.isArray(payload.vitals) ? payload.vitals.length : 0,
      environment: Array.isArray(payload.environment) ? payload.environment.length : 0,
      locations: Array.isArray(payload.locations) ? payload.locations.length : 0,
    },
  };
}

/**
 * Create an explicit user-consent request for up to 7 days of local telemetry history.
 */
async function createHistoryRequest(body, user, requestMeta = {}) {
  const { deviceId, hours, from, to, reason } = body || {};

  if (!deviceId || typeof deviceId !== "string") {
    throw new AppError("deviceId is required", 400, "VALIDATION_ERROR");
  }

  const normalizedDeviceId = deviceId.trim().toUpperCase();
  const { since, until } = parseHistoryWindow({ hours, from, to }, 72);

  const device = await Device.findOne({
    deviceId: normalizedDeviceId,
    status: "active",
  });

  if (!device) {
    throw new AppError("Active device not found", 404, "DEVICE_NOT_FOUND");
  }

  const role = user.role || "citizen";
  if (role === "citizen" && String(device.userId) !== String(user._id)) {
    throw new AppError(
      "Citizens may only request historical telemetry for their own paired wearables",
      403,
      "FORBIDDEN",
    );
  }

  const requestId = crypto.randomUUID();

  await recordFailClosedAudit({
    actorId: user._id,
    actorRole: role,
    targetResource: `HistoryShareRequest:${requestId}`,
    metadata: {
      event: "REQUEST_CREATED",
      deviceId: normalizedDeviceId,
      targetUserId: String(device.userId),
      windowStart: since,
      windowEnd: until,
    },
    requestMeta,
  });

  const cleanReason =
    typeof reason === "string" && reason.trim()
      ? reason.trim().slice(0, 240)
      : "Multi-day incident and telemetry review";

  const created = await HistoryShareRequest.create({
    requestId,
    deviceId: normalizedDeviceId,
    targetUserId: device.userId,
    requestedByUserId: user._id,
    requestedByRole: role,
    windowStart: since,
    windowEnd: until,
    reason: cleanReason,
    status: "pending",
    expiresAt: new Date(Date.now() + REQUEST_TTL_MS),
  });

  socketManager.broadcastTelemetry({
    type: "history_share_requested",
    userId: String(device.userId),
    deviceId: normalizedDeviceId,
    data: summarizeRequest(created),
  });

  return summarizeRequest(created);
}

/**
 * List pending history-share requests awaiting approval from the authenticated user.
 */
async function listPendingRequestsForUser(user) {
  const docs = await HistoryShareRequest.find({
    targetUserId: user._id,
    status: "pending",
    expiresAt: { $gt: new Date() },
  })
    .select("-payload")
    .sort({ createdAt: -1 })
    .limit(20);

  return docs.map(summarizeRequest);
}

/**
 * List recent history-share requests initiated by the authenticated requester.
 */
async function listOutgoingRequests(user, deviceId) {
  const query = {
    requestedByUserId: user._id,
    expiresAt: { $gt: new Date() },
  };
  if (deviceId && typeof deviceId === "string") {
    query.deviceId = deviceId.trim().toUpperCase();
  }

  const docs = await HistoryShareRequest.find(query)
    .sort({ createdAt: -1 })
    .limit(20);

  return docs.map(summarizeRequest);
}

/**
 * Approve (and upload bounded local telemetry) or reject a pending history request.
 */
async function respondToHistoryRequest(requestId, body, user, requestMeta = {}) {
  if (!requestId || typeof requestId !== "string") {
    throw new AppError("requestId is required", 400, "VALIDATION_ERROR");
  }

  const { decision, payload } = body || {};
  if (!["approve", "reject"].includes(decision)) {
    throw new AppError("decision must be 'approve' or 'reject'", 400, "VALIDATION_ERROR");
  }

  const doc = await HistoryShareRequest.findOne({
    requestId: requestId.trim(),
    expiresAt: { $gt: new Date() },
  });

  if (!doc) {
    throw new AppError("History request not found or expired", 404, "REQUEST_NOT_FOUND");
  }

  if (String(doc.targetUserId) !== String(user._id)) {
    throw new AppError(
      "Only the wearable owner can approve or reject telemetry history sharing",
      403,
      "FORBIDDEN",
    );
  }

  if (doc.status !== "pending") {
    throw new AppError(
      `History request has already been ${doc.status}`,
      409,
      "REQUEST_ALREADY_HANDLED",
    );
  }

  await recordFailClosedAudit({
    actorId: user._id,
    actorRole: user.role || "citizen",
    targetResource: `HistoryShareRequest:${doc.requestId}`,
    metadata: {
      event: decision === "approve" ? "USER_APPROVED" : "USER_REJECTED",
      deviceId: doc.deviceId,
      windowStart: doc.windowStart,
      windowEnd: doc.windowEnd,
    },
    requestMeta,
  });

  const now = new Date();
  const nextStatus = decision === "reject" ? "rejected" : "fulfilled";
  const nextPayload =
    decision === "reject"
      ? { vitals: [], environment: [], locations: [] }
      : sanitizeTelemetrySlice(payload || {}, doc.windowStart, doc.windowEnd);

  const updated = await HistoryShareRequest.findOneAndUpdate(
    {
      requestId: doc.requestId,
      targetUserId: user._id,
      status: "pending",
      expiresAt: { $gt: now },
    },
    {
      $set: {
        status: nextStatus,
        payload: nextPayload,
        respondedAt: now,
      },
    },
    { new: true },
  );

  if (!updated) {
    throw new AppError(
      "History request has already been handled or expired",
      409,
      "REQUEST_ALREADY_HANDLED",
    );
  }

  const summary = summarizeRequest(updated);
  socketManager.broadcastTelemetry({
    type: "history_share_updated",
    userId: String(updated.requestedByUserId),
    deviceId: updated.deviceId,
    data: summary,
  });

  return summary;
}

/**
 * Retrieve fulfilled telemetry snapshot with mandatory fail-closed audit logging.
 */
async function getHistoryRequestSnapshot(requestId, user, requestMeta = {}) {
  if (!requestId || typeof requestId !== "string") {
    throw new AppError("requestId is required", 400, "VALIDATION_ERROR");
  }

  const doc = await HistoryShareRequest.findOne({
    requestId: requestId.trim(),
    expiresAt: { $gt: new Date() },
  });

  if (!doc) {
    throw new AppError("History request not found or expired", 404, "REQUEST_NOT_FOUND");
  }

  const isRequester = String(doc.requestedByUserId) === String(user._id);
  const isTargetOwner = String(doc.targetUserId) === String(user._id);
  const isAdmin = user.role === "admin";

  if (!isRequester && !isTargetOwner && !isAdmin) {
    throw new AppError("Not authorized to access this history snapshot", 403, "FORBIDDEN");
  }

  await recordFailClosedAudit({
    actorId: user._id,
    actorRole: user.role || "citizen",
    targetResource: `HistoryShareRequest:${doc.requestId}`,
    metadata: {
      event: "SNAPSHOT_ACCESSED",
      deviceId: doc.deviceId,
      status: doc.status,
    },
    requestMeta,
  });

  return {
    ...summarizeRequest(doc),
    payload:
      doc.status === "fulfilled"
        ? doc.payload || { vitals: [], environment: [], locations: [] }
        : { vitals: [], environment: [], locations: [] },
  };
}

module.exports = {
  MAX_SHARED_READINGS,
  sanitizeTelemetrySlice,
  createHistoryRequest,
  listPendingRequestsForUser,
  listOutgoingRequests,
  respondToHistoryRequest,
  getHistoryRequestSnapshot,
};
