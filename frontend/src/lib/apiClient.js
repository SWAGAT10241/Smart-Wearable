import { API_URL } from "../config/env";
import { ApiError } from "../utils/errors";

// ------------------------------------------------------------
// AUTH TOKEN
// ------------------------------------------------------------

export function getToken() {
  try {
    return localStorage.getItem("trailguard_token");
  } catch {
    return null;
  }
}

export function saveToken(token) {
  try {
    localStorage.setItem("trailguard_token", token);
  } catch (err) {
    console.error("[Auth] Failed to persist token:", err);
  }
}

export function clearToken() {
  try {
    localStorage.removeItem("trailguard_token");
  } catch (err) {
    console.error("[Auth] Failed to clear token:", err);
  }
}

// ------------------------------------------------------------
// GENERIC REQUEST WITH ERROR HANDLING
// ------------------------------------------------------------

const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_GET_RETRY_DELAYS_MS = [300, 800];
const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);
const inFlightGetRequests = new Map();

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createAbortLink(externalSignal, timeoutMs) {
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  let abortedByCaller = Boolean(externalSignal?.aborted);
  let abortedByTimeout = false;

  if (controller && externalSignal?.aborted) {
    controller.abort(externalSignal.reason);
  }

  const onExternalAbort = () => {
    abortedByCaller = true;
    controller?.abort(externalSignal?.reason);
  };

  if (controller && externalSignal && !externalSignal.aborted) {
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timeoutId =
    controller &&
    !abortedByCaller &&
    Number.isFinite(timeoutMs) &&
    timeoutMs > 0
      ? setTimeout(() => {
          abortedByTimeout = true;
          controller.abort();
        }, timeoutMs)
      : null;

  return {
    signal: controller?.signal || externalSignal,
    isCallerAbort: () => abortedByCaller || Boolean(externalSignal?.aborted),
    isTimeoutAbort: () => abortedByTimeout,
    cleanup: () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    },
  };
}

async function executeRequest(
  path,
  normalizedMethod,
  headers,
  { body, timeoutMs, retryDelaysMs, signal: externalSignal },
) {
  const maxAttempts = normalizedMethod === "GET" ? retryDelaysMs.length + 1 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (externalSignal?.aborted) {
      throw new ApiError("Request cancelled.", 0, "REQUEST_CANCELLED");
    }

    const abortLink = createAbortLink(externalSignal, timeoutMs);

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method: normalizedMethod,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        ...(abortLink.signal ? { signal: abortLink.signal } : {}),
      });
    } catch (networkError) {
      if (abortLink.isCallerAbort()) {
        throw new ApiError("Request cancelled.", 0, "REQUEST_CANCELLED");
      }
      if (attempt < maxAttempts - 1) {
        await waitMs(retryDelaysMs[attempt] ?? 300);
        continue;
      }
      const isTimeout =
        abortLink.isTimeoutAbort() || networkError?.name === "AbortError";
      throw new ApiError(
        isTimeout
          ? "Request timed out. Please try again shortly."
          : "Network unavailable. Please check your connection.",
        0,
        isTimeout ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
      );
    } finally {
      abortLink.cleanup();
    }

    if (
      RETRYABLE_STATUS_CODES.has(response.status) &&
      attempt < maxAttempts - 1
    ) {
      await waitMs(retryDelaysMs[attempt] ?? 300);
      continue;
    }

    let data;
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const requestId =
        response.headers?.get?.("x-request-id") || data.requestId || null;
      const isServerError = response.status >= 500;
      const message = isServerError
        ? "Service is temporarily busy. Please try again in a moment."
        : data.error || data.message || `Request failed (${response.status})`;
      const details = requestId
        ? { ...(data.details && typeof data.details === "object" ? data.details : {}), requestId }
        : data.details;

      throw new ApiError(
        message,
        response.status,
        data.code || "REQUEST_FAILED",
        details,
      );
    }

    return data;
  }

  throw new ApiError(
    "Service is temporarily busy. Please try again in a moment.",
    503,
    "SERVICE_UNAVAILABLE",
  );
}

export async function request(
  path,
  {
    method = "GET",
    body,
    auth = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retryDelaysMs = DEFAULT_GET_RETRY_DELAYS_MS,
    dedupe = true,
    signal,
  } = {},
) {
  const normalizedMethod = String(method || "GET").toUpperCase();
  const headers = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = getToken();
    if (!token) {
      throw new ApiError("Authentication required", 401, "UNAUTHENTICATED");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  if (normalizedMethod === "GET" && dedupe && !signal) {
    const key = `GET:${API_URL}${path}:${headers.Authorization || ""}`;
    const existing = inFlightGetRequests.get(key);
    if (existing) {
      return existing;
    }
    const promise = executeRequest(path, normalizedMethod, headers, {
      body,
      timeoutMs,
      retryDelaysMs,
      signal,
    }).finally(() => {
      inFlightGetRequests.delete(key);
    });
    inFlightGetRequests.set(key, promise);
    return promise;
  }

  return executeRequest(path, normalizedMethod, headers, {
    body,
    timeoutMs,
    retryDelaysMs,
    signal,
  });
}

// ------------------------------------------------------------
// AUTH
// ------------------------------------------------------------

export const authApi = {
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: payload,
    }),
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: payload,
    }),
  completeProfile: (payload) =>
    request("/auth/complete-profile", {
      method: "PATCH",
      body: payload,
      auth: true,
    }),
  me: () =>
    request("/auth/me", {
      auth: true,
    }),
  googleConfig: () => request("/auth/google/config"),
  googleOneTap: (payload) =>
    request("/auth/google/one-tap", {
      method: "POST",
      body: payload,
    }),
  setupTwoFactor: () =>
    request("/auth/2fa/setup", {
      method: "POST",
      auth: true,
    }),
  enableTwoFactor: (code) =>
    request("/auth/2fa/enable", {
      method: "POST",
      body: { code },
      auth: true,
    }),
  disableTwoFactor: (code) =>
    request("/auth/2fa/disable", {
      method: "POST",
      body: { code },
      auth: true,
    }),
  listSessions: () =>
    request("/auth/sessions", {
      auth: true,
    }),
  revokeSession: (familyId) =>
    request(`/auth/sessions/${encodeURIComponent(String(familyId || ""))}`, {
      method: "DELETE",
      auth: true,
    }),
  googleLoginUrl: () => `${API_URL}/auth/google`,
};

function buildHistoryQuery(deviceId, windowOrHours = 24) {
  const params = new URLSearchParams({ deviceId: String(deviceId || "") });
  if (windowOrHours && typeof windowOrHours === "object") {
    if (windowOrHours.from) params.set("from", windowOrHours.from);
    if (windowOrHours.to) params.set("to", windowOrHours.to);
    if (windowOrHours.hours != null) params.set("hours", String(windowOrHours.hours));
  } else {
    params.set("hours", String(windowOrHours));
  }
  return params.toString();
}

// ------------------------------------------------------------
// VITALS
// ------------------------------------------------------------

export const vitalsApi = {
  latest: (deviceId, { signal } = {}) =>
    request(`/vitals/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
      signal,
    }),
  history: (deviceId, windowOrHours = 1, { signal } = {}) =>
    request(`/vitals/history?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
      signal,
    }),
  stats: (deviceId, windowOrHours = 1, { signal } = {}) =>
    request(`/vitals/stats?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
      signal,
    }),
};

// ------------------------------------------------------------
// ENVIRONMENT
// ------------------------------------------------------------

export const environmentApi = {
  latest: (deviceId, { signal } = {}) =>
    request(`/environment/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
      signal,
    }),
  history: (deviceId, windowOrHours = 1, { signal } = {}) =>
    request(
      `/environment/history?${buildHistoryQuery(deviceId, windowOrHours)}`,
      {
        auth: true,
        signal,
      },
    ),
  stats: (deviceId, windowOrHours = 1, { signal } = {}) =>
    request(
      `/environment/stats?${buildHistoryQuery(deviceId, windowOrHours)}`,
      {
        auth: true,
        signal,
      },
    ),
};

// ------------------------------------------------------------
// LOCATION
// ------------------------------------------------------------

export const locationApi = {
  latest: (deviceId, { signal } = {}) =>
    request(`/location/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
      signal,
    }),

  history: (deviceId, windowOrHours = 24, { signal } = {}) =>
    request(`/location/history?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
      signal,
    }),
};

// ------------------------------------------------------------
// FALLS
// ------------------------------------------------------------

export const fallsApi = {
  all: (deviceId, { signal } = {}) =>
    request(`/falls?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
      signal,
    }),

  latest: (deviceId) =>
    request(`/falls/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
    }),

  updateStatus: (id, status) =>
    request(`/falls/${id}`, {
      method: "PATCH",
      body: { status },
      auth: true,
    }),
};

// ------------------------------------------------------------
// DEVICES
// ------------------------------------------------------------

export const devicesApi = {
  all: () =>
    request("/devices", {
      auth: true,
    }),

  register: (deviceId, deviceName = "TrailGuard Wearable") =>
    request("/devices/register", {
      method: "POST",
      body: {
        deviceId,
        deviceName,
      },
      auth: true,
    }),

  rename: (deviceId, deviceName) =>
    request(`/devices/${encodeURIComponent(deviceId)}`, {
      method: "PATCH",
      body: {
        deviceName,
      },
      auth: true,
    }),

  updateStatus: (deviceId, status) =>
    request(`/devices/${encodeURIComponent(deviceId)}/status`, {
      method: "PATCH",
      body: { status },
      auth: true,
    }),

  remove: (deviceId) =>
    request(`/devices/${encodeURIComponent(deviceId)}`, {
      method: "DELETE",
      auth: true,
    }),
};

// ------------------------------------------------------------
// DEVICE PAIRING (DAY 3 SECURE PAIRING & TELEMETRY RECEIPTS)
// ------------------------------------------------------------

export const devicePairingApi = {
  start: (deviceId, bootstrapToken) =>
    request("/devices/pairing-challenges", {
      method: "POST",
      body: { deviceId, bootstrapToken },
      auth: true,
    }),
  complete: (challengeId, proof) =>
    request(`/devices/pairing-challenges/${encodeURIComponent(challengeId)}/complete`, {
      method: "POST",
      body: proof,
      auth: true,
    }),
  telemetryReceipt: (deviceId, challengeId, nonce) =>
    request("/devices/telemetry-receipts", {
      method: "POST",
      body: { deviceId, challengeId, nonce },
      auth: true,
    }),
};

// ------------------------------------------------------------
// EMERGENCY & RESCUE SESSIONS (DAY 5 REAL-TIME COMMUNICATION)
// ------------------------------------------------------------

export const emergencyApi = {
  getWsTicket: () =>
    request("/emergency/ws-ticket", {
      method: "POST",
      auth: true,
    }),
  createSession: (payload) =>
    request("/emergency/sessions", {
      method: "POST",
      body: payload,
      auth: true,
    }),
  activeSessions: () =>
    request("/emergency/sessions/active", {
      auth: true,
    }),
  getSession: (sessionId) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}`, {
      auth: true,
    }),
  updateStatus: (sessionId, status, resolutionNote) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/status`, {
      method: "PATCH",
      body: { status, resolutionNote },
      auth: true,
    }),
  updateLocation: (sessionId, location) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/location`, {
      method: "POST",
      body: location,
      auth: true,
    }),
  updateRisk: (sessionId, risk) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/risk`, {
      method: "POST",
      body: risk,
      auth: true,
    }),
  joinSession: (sessionId, responderId) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/responders`, {
      method: "POST",
      body: { responderId },
      auth: true,
    }),
  getAudit: (sessionId) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/audit`, {
      auth: true,
    }),
  getHistoricalData: (sessionId) =>
    request(`/emergency/sessions/${encodeURIComponent(sessionId)}/historical`, {
      auth: true,
    }),
};

// ------------------------------------------------------------
// CONSENT-BASED USER HISTORY PULL REQUESTS
// ------------------------------------------------------------

export const historyRequestsApi = {
  create: (payload) =>
    request("/history-requests", {
      method: "POST",
      body: payload,
      auth: true,
    }),
  pending: () =>
    request("/history-requests/pending", {
      auth: true,
    }),
  outgoing: (deviceId) => {
    const query = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : "";
    return request(`/history-requests/outgoing${query}`, {
      auth: true,
    });
  },
  respond: (requestId, decision, payload = null) =>
    request(`/history-requests/${encodeURIComponent(requestId)}/respond`, {
      method: "POST",
      body: { decision, payload },
      auth: true,
    }),
  snapshot: (requestId) =>
    request(`/history-requests/${encodeURIComponent(requestId)}`, {
      auth: true,
    }),
};

export default {
  authApi,
  vitalsApi,
  environmentApi,
  locationApi,
  fallsApi,
  devicesApi,
  devicePairingApi,
  emergencyApi,
  historyRequestsApi,
  getToken,
  saveToken,
  clearToken,
  request,
};
