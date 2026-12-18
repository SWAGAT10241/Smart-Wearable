import { getToken } from "./storage";
import { API_URL, WS_URL } from "../config/env";
import {
  enqueueOfflineEmergencyAction,
  flushOfflineEmergencyQueue,
} from "./offlineEmergencyQueue";

export { WS_URL };

const DEFAULT_TIMEOUT_MS = 12000;
const GET_RETRY_DELAYS_MS = [350, 900];
const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path, { method = "GET", body, auth = false, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const normalizedMethod = String(method || "GET").toUpperCase();
  const headers = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = await getToken();

    if (!token) {
      throw new Error("Authentication required");
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const maxAttempts = normalizedMethod === "GET" ? GET_RETRY_DELAYS_MS.length + 1 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId =
      controller && Number.isFinite(timeoutMs) && timeoutMs > 0
        ? setTimeout(() => controller.abort(), timeoutMs)
        : null;

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method: normalizedMethod,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        ...(controller ? { signal: controller.signal } : {}),
      });
    } catch {
      if (attempt < maxAttempts - 1) {
        await waitMs(GET_RETRY_DELAYS_MS[attempt] ?? 350);
        continue;
      }
      const err = new Error(
        "TrailGuard server is temporarily unreachable. Offline safety protections remain active.",
      );
      err.retryable = true;
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }

    if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < maxAttempts - 1) {
      await waitMs(GET_RETRY_DELAYS_MS[attempt] ?? 350);
      continue;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const isServerError = response.status >= 500;
      const err = new Error(
        isServerError
          ? "Service temporarily busy. Your data is safe — retrying shortly."
          : data.error || `Request failed (${response.status})`,
      );
      err.status = response.status;
      err.retryable = isServerError;
      throw err;
    }

    return data;
  }

  throw new Error("Service temporarily busy. Please try again.");
}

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

export const vitalsApi = {
  latest: (deviceId) =>
    request(`/vitals/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
    }),

  history: (deviceId, windowOrHours = 24) =>
    request(`/vitals/history?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
    }),

  stats: (deviceId, windowOrHours = 24) =>
    request(`/vitals/stats?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
    }),
};

export const environmentApi = {
  latest: (deviceId) =>
    request(`/environment/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
    }),

  history: (deviceId, windowOrHours = 24) =>
    request(
      `/environment/history?${buildHistoryQuery(deviceId, windowOrHours)}`,
      { auth: true },
    ),

  stats: (deviceId, windowOrHours = 24) =>
    request(`/environment/stats?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
    }),
};

export const locationApi = {
  latest: (deviceId) =>
    request(`/location/latest?deviceId=${encodeURIComponent(deviceId)}`, {
      auth: true,
    }),

  history: (deviceId, windowOrHours = 24) =>
    request(`/location/history?${buildHistoryQuery(deviceId, windowOrHours)}`, {
      auth: true,
    }),
};

export const fallsApi = {
  all: (deviceId) =>
    request(`/falls?deviceId=${encodeURIComponent(deviceId)}`, { auth: true }),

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

export const emergencyApi = {
  getWsTicket: () =>
    request("/emergency/ws-ticket", {
      method: "POST",
      auth: true,
    }),

  dossierKey: () =>
    request("/emergency/sessions/dossier-key", {
      auth: true,
    }),

  createSession: async (payload) => {
    try {
      return await request("/emergency/sessions", {
        method: "POST",
        body: payload,
        auth: true,
      });
    } catch (error) {
      if (error?.retryable !== false) {
        const queued = await enqueueOfflineEmergencyAction({
          path: "/emergency/sessions",
          method: "POST",
          body: payload,
        });
        return {
          queuedOffline: true,
          offlineActionId: queued.id,
        };
      }
      throw error;
    }
  },

  flushOfflineActions: () =>
    flushOfflineEmergencyQueue((action) =>
      request(action.path, {
        method: action.method,
        body: action.body,
        auth: true,
      }),
    ),
};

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

  remove: (deviceId) =>
    request(`/devices/${encodeURIComponent(deviceId)}`, {
      method: "DELETE",
      auth: true,
    }),
};

export const historyRequestsApi = {
  pending: () =>
    request("/history-requests/pending", {
      auth: true,
    }),

  respond: (requestId, decision, payload = null) =>
    request(`/history-requests/${encodeURIComponent(requestId)}/respond`, {
      method: "POST",
      body: { decision, payload },
      auth: true,
    }),
};

export { API_URL };
