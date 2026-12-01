const { WebSocketServer } = require("ws");
const webSocketTicketService = require("../services/webSocketTicketService");

const clients = new Set();

const RESCUE_ROLES = new Set(["responder", "coordinator", "admin"]);
const OWNER_SCOPED_TYPES = new Set([
  "vitals",
  "environment",
  "location",
  "fall_detected",
  "fall_status_update",
]);

/**
 * Extract offered WebSocket subprotocols from the HTTP upgrade request.
 *
 * @param {import("http").IncomingMessage} request
 * @returns {string[]}
 */
function parseOfferedProtocols(request) {
  const header = request?.headers?.["sec-websocket-protocol"];
  if (typeof header !== "string" || !header.trim()) {
    return [];
  }
  return header
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Check whether the WebSocket upgrade URL carries forbidden credential query params.
 *
 * @param {string|undefined} requestUrl
 * @returns {boolean}
 */
function hasQueryCredentials(requestUrl) {
  if (typeof requestUrl !== "string" || !requestUrl.includes("?")) {
    return false;
  }
  const query = requestUrl.slice(requestUrl.indexOf("?") + 1);
  const params = new URLSearchParams(query);
  return params.has("token") || params.has("ticket") || params.has("auth");
}

/**
 * Validate and authenticate a newly connected WebSocket client via single-use ticket.
 * Fails closed on missing, malformed, query-passed, or invalid tickets.
 *
 * @param {import("ws").WebSocket} ws
 * @param {import("http").IncomingMessage} request
 * @returns {Promise<boolean>}
 */
async function authenticateConnection(ws, request) {
  if (hasQueryCredentials(request?.url)) {
    ws.close(4001, "Credentials in URL query are prohibited");
    return false;
  }

  const offeredProtocols = parseOfferedProtocols(request);
  const ticketProtocol = offeredProtocols.find((p) => p.startsWith("ticket."));

  if (!ticketProtocol) {
    ws.close(4001, "Authentication required");
    return false;
  }

  const ticketString = ticketProtocol.slice("ticket.".length).trim();
  if (!ticketString) {
    ws.close(4001, "Authentication required");
    return false;
  }

  let auth;
  try {
    auth = await webSocketTicketService.consumeTicket(ticketString);
  } catch (err) {
    console.error("Error validating WebSocket ticket:", err.message);
    ws.close(4001, "Authentication error");
    return false;
  }

  if (!auth || !auth.userId) {
    ws.close(4001, "Invalid or expired ticket");
    return false;
  }

  if (ws.readyState !== ws.OPEN) {
    return false;
  }

  ws.userId = String(auth.userId);
  ws.role = auth.role || "citizen";
  ws.subscribedSessions = new Set();
  return true;
}

/**
 * Handle inbound WebSocket control messages (session subscriptions / ping).
 *
 * @param {import("ws").WebSocket} ws
 * @param {Buffer|string} rawData
 */
function handleClientMessage(ws, rawData) {
  let msg;
  try {
    msg = JSON.parse(typeof rawData === "string" ? rawData : rawData.toString("utf8"));
  } catch {
    return;
  }

  if (!msg || typeof msg !== "object") {
    return;
  }

  if (
    msg.type === "subscribe_session" &&
    typeof msg.sessionId === "string" &&
    msg.sessionId.trim() &&
    RESCUE_ROLES.has(ws.role)
  ) {
    ws.subscribedSessions.add(msg.sessionId.trim());
  } else if (msg.type === "unsubscribe_session" && typeof msg.sessionId === "string") {
    ws.subscribedSessions.delete(msg.sessionId.trim());
  }
}

/**
 * Determine whether an authenticated WebSocket client should receive a message.
 *
 * @param {import("ws").WebSocket} client
 * @param {object} message
 * @param {object} [options]
 * @returns {boolean}
 */
function shouldDeliverToClient(client, message, options = {}) {
  if (!client || client.readyState !== client.OPEN || !client.userId) {
    return false;
  }

  const targetUserId =
    options.userId ?? message?.userId ?? message?.data?.userId ?? null;
  const targetSessionId =
    options.sessionId ?? message?.sessionId ?? message?.data?.sessionId ?? null;
  const messageType = message?.type;

  // 1. General new emergency feed alerts go only to rescue personnel (and the owner)
  if (messageType === "emergency_session_created") {
    if (RESCUE_ROLES.has(client.role)) {
      return true;
    }
    return Boolean(targetUserId && String(client.userId) === String(targetUserId));
  }

  // 2. Session-scoped messages go to explicit session subscribers (or the owner)
  if (targetSessionId) {
    if (RESCUE_ROLES.has(client.role) && client.subscribedSessions?.has(String(targetSessionId))) {
      return true;
    }
    if (targetUserId && String(client.userId) === String(targetUserId)) {
      return true;
    }
    return false;
  }

  // 3. Telemetry and fall events are strictly owner-scoped (fail closed if targetUserId missing)
  if (OWNER_SCOPED_TYPES.has(messageType)) {
    if (!targetUserId) {
      return false;
    }
    return String(client.userId) === String(targetUserId);
  }

  // 4. Other targeted messages require explicit userId match
  if (targetUserId) {
    return String(client.userId) === String(targetUserId);
  }

  return false;
}

/**
 * Initialize WebSocket server bound to HTTP server.
 *
 * @param {import("http").Server} server
 * @returns {WebSocketServer}
 */
function initWebSocket(server) {
  const wss = new WebSocketServer({
    server,
    path: "/live",
    handleProtocols: (protocols) => {
      if (protocols.has("trailguard")) {
        return "trailguard";
      }
      return false;
    },
  });

  wss.on("connection", async (ws, request) => {
    const authenticated = await authenticateConnection(ws, request);
    if (!authenticated) {
      return;
    }

    clients.add(ws);

    ws.on("message", (data) => {
      handleClientMessage(ws, data);
    });

    ws.on("close", () => {
      clients.delete(ws);
    });

    ws.on("error", (error) => {
      console.error("WebSocket client error:", error.message);
      clients.delete(ws);
    });
  });

  return wss;
}

/**
 * Deliver JSON payload strictly to authorized, scoped WebSocket clients.
 *
 * @param {object} message
 * @param {object} [options]
 */
function broadcast(message, options = {}) {
  const payload = JSON.stringify(message);
  clients.forEach((client) => {
    try {
      if (shouldDeliverToClient(client, message, options)) {
        client.send(payload);
      }
    } catch (error) {
      console.error("WebSocket broadcast error:", error.message);
    }
  });
}

module.exports = {
  clients,
  broadcast,
  initWebSocket,
  authenticateConnection,
  shouldDeliverToClient,
  hasQueryCredentials,
};
