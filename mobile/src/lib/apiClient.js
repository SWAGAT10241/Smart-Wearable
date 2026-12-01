import { getToken } from "./storage";
import { API_URL, WS_URL } from "../config/env";

export { WS_URL };

async function request(path, { method = "GET", body, auth = false } = {}) {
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

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error(
      "Could not connect to TrailGuard server. Make sure your Mac and device are on the same Wi-Fi network and the backend is running.",
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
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

  createSession: (payload) =>
    request("/emergency/sessions", {
      method: "POST",
      body: payload,
      auth: true,
    }),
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

export const emergencyApi = {
  getWsTicket: () =>
    request("/emergency/ws-ticket", {
      method: "POST",
      auth: true,
    }),
};

export { API_URL };
