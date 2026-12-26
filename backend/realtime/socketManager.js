const crypto = require("crypto");
const { WebSocketServer } = require("ws");
const jwt = require("jsonwebtoken");
const config = require("../config/env");
const webSocketTicketService = require("../services/webSocketTicketService");
const EmergencySession = require("../models/EmergencySession");
const { createRedisPubSubBridge } = require("./redisPubSub");

const clients = new Set();
const INSTANCE_ID = crypto.randomUUID();
let clusterBridge = null;

/**
 * Authorize whether a user has permission to subscribe to a specific emergency session.
 *
 * @param {string} userId
 * @param {string} role
 * @param {string} sessionId
 * @returns {Promise<boolean>}
 */
async function authorizeSessionSubscription(userId, role, sessionId) {
  if (role === "admin" || role === "coordinator") {
    return true;
  }

  if (!sessionId || typeof sessionId !== "string") {
    return false;
  }

  try {
    const session = await EmergencySession.findOne({ sessionId }).select("userId activeResponders status");
    if (!session) {
      return false;
    }

    if (role === "citizen") {
      return session.userId === userId;
    }

    if (role === "responder") {
      return (
        Array.isArray(session.activeResponders) &&
        session.activeResponders.some((r) => r.responderId === userId)
      );
    }

    return false;
  } catch (error) {
    return false;
  }
}

/**
 * Broadcast an emergency event strictly to clients subscribed to that sessionId
 * or registered to the global rescue emergency feed.
 *
 * @param {string} sessionId
 * @param {string} type
 * @param {object} data
 */
function deliverEmergencyEventLocal(sessionId, type, data) {
  const payload = JSON.stringify({ type, sessionId, data });

  for (const client of clients) {
    try {
      if (client && client.readyState === client.OPEN) {
        const isSubscribedToSession = client.subscriptions && client.subscriptions.has(sessionId);
        const isEmergencyFeedListener = Boolean(client.subscribedToEmergencyFeed);

        if (isSubscribedToSession || isEmergencyFeedListener) {
          client.send(payload);
        }
      }
    } catch (error) {
      // client send error handled silently
    }
  }
}

function broadcastEmergencyEvent(sessionId, type, data) {
  deliverEmergencyEventLocal(sessionId, type, data);
  clusterBridge?.publish({
    instanceId: INSTANCE_ID,
    kind: "emergency",
    sessionId,
    type,
    data,
  });
}

function deliverTelemetryLocal({ type, userId, deviceId, data }) {
  if (!userId) {
    return;
  }

  const targetUserId = String(userId);
  const sourceData =
    data && typeof data.toObject === "function" ? data.toObject() : data;
  const cleanData = {};
  if (sourceData && typeof sourceData === "object") {
    for (const [key, value] of Object.entries(sourceData)) {
      if (key !== "secretInternalField" && (key === "_id" || !key.startsWith("_"))) {
        cleanData[key] = value;
      }
    }
  }

  const payload = JSON.stringify({ type, deviceId, data: cleanData });

  for (const client of clients) {
    try {
      if (
        client &&
        client.readyState === client.OPEN &&
        client.userId != null &&
        String(client.userId) === targetUserId
      ) {
        client.send(payload);
      }
    } catch (error) {
      // client send error handled silently
    }
  }
}

function broadcastTelemetry({ type, userId, deviceId, data }) {
  if (!userId) {
    return;
  }
  const sourceData =
    data && typeof data.toObject === "function" ? data.toObject() : data;
  deliverTelemetryLocal({ type, userId, deviceId, data: sourceData });
  clusterBridge?.publish({
    instanceId: INSTANCE_ID,
    kind: "telemetry",
    type,
    userId: String(userId),
    deviceId,
    data: sourceData,
  });
}

function handleClusterMessage(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.instanceId === INSTANCE_ID) {
      return;
    }
    if (parsed.kind === "telemetry") {
      deliverTelemetryLocal(parsed);
    } else if (parsed.kind === "emergency") {
      deliverEmergencyEventLocal(parsed.sessionId, parsed.type, parsed.data);
    }
  } catch {
    // Ignore malformed pub/sub frames
  }
}

function initClusterPubSub(redisConfig = config.redis, customBridgeFactory = createRedisPubSubBridge) {
  if (clusterBridge || !redisConfig?.host) {
    return clusterBridge;
  }
  clusterBridge = customBridgeFactory({
    host: redisConfig.host,
    port: redisConfig.port || 6379,
    username: redisConfig.username || "",
    password: redisConfig.password || "",
    tls: Boolean(redisConfig.tls),
    onMessage: handleClusterMessage,
  });
  return clusterBridge;
}

function closeClusterPubSub() {
  clusterBridge?.close?.();
  clusterBridge = null;
}

function getClusterPubSubStatus() {
  if (!config.redis?.host && !clusterBridge) {
    return "unconfigured";
  }
  return clusterBridge?.isConnected?.() ? "connected" : "reconnecting";
}

/**
 * Legacy broadcast callback wrapper: fails closed unless a target userId is supplied,
 * forwarding strictly to user-scoped broadcastTelemetry delivery (Invariant 6).
 *
 * @param {object} message
 */
function broadcast(message) {
  if (!message || !message.userId) {
    return;
  }
  broadcastTelemetry(message);
}

/**
 * Initialize WebSocket server bound to HTTP server with strict single-use ticket
 * and Bearer token upgrade authentication.
 *
 * @param {import("http").Server} server
 * @returns {WebSocketServer}
 */
function initWebSocket(server) {
  const wss = new WebSocketServer({
    noServer: true,
  });

  server.on("upgrade", async (request, socket, head) => {
    const rawUrl = request.url || "";
    const [pathname, search] = rawUrl.split("?");

    if (pathname !== "/live") {
      return;
    }

    // Prohibit credentials in query string to prevent access log leakage
    if (search) {
      const params = new URLSearchParams(search);
      if (params.has("ticket") || params.has("token")) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
    }

    let auth = null;

    // Check Sec-WebSocket-Protocol for single-use ticket
    const offeredProtocols = (request.headers["sec-websocket-protocol"] || "")
      .split(",")
      .map((p) => p.trim());
    const ticketProtocol = offeredProtocols.find((p) => p.startsWith("ticket."));

    if (ticketProtocol) {
      const ticketString = ticketProtocol.slice(7);
      try {
        auth = await webSocketTicketService.consumeTicket(ticketString);
      } catch (err) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      if (!auth) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
    } else if (
      request.headers.authorization &&
      request.headers.authorization.startsWith("Bearer ")
    ) {
      const token = request.headers.authorization.slice(7).trim();
      try {
        const decoded = jwt.verify(token, config.jwtSecret);
        auth = { userId: decoded.id || decoded.userId, role: decoded.role };
      } catch (err) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
    }

    if (!auth) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      ws.userId = auth.userId;
      ws.role = auth.role;
      ws.subscriptions = new Set();
      ws.subscribedToEmergencyFeed = false;
      wss.emit("connection", ws, request);
    });
  });

  wss.on("connection", (ws) => {
    ws.subscriptions = ws.subscriptions || new Set();
    clients.add(ws);

    ws.on("message", async (rawMessage) => {
      try {
        const msg = JSON.parse(rawMessage.toString());
        if (msg.action === "subscribe" && msg.sessionId) {
          const allowed = await authorizeSessionSubscription(ws.userId, ws.role, msg.sessionId);
          if (allowed) {
            ws.subscriptions.add(msg.sessionId);
            ws.send(JSON.stringify({ type: "subscribed", sessionId: msg.sessionId }));
          } else {
            ws.send(JSON.stringify({ type: "error", error: "Unauthorized session subscription" }));
          }
        } else if (msg.action === "unsubscribe" && msg.sessionId) {
          ws.subscriptions.delete(msg.sessionId);
          ws.send(JSON.stringify({ type: "unsubscribed", sessionId: msg.sessionId }));
        } else if (msg.action === "subscribe_feed") {
          if (["admin", "coordinator", "responder"].includes(ws.role)) {
            ws.subscribedToEmergencyFeed = true;
            ws.send(JSON.stringify({ type: "subscribed_feed" }));
          }
        }
      } catch (err) {
        // invalid JSON or malformed client frame ignored
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
    });

    ws.on("error", () => {
      clients.delete(ws);
    });
  });

  return wss;
}

module.exports = {
  clients,
  broadcast,
  broadcastEmergencyEvent,
  broadcastTelemetry,
  authorizeSessionSubscription,
  initWebSocket,
  initClusterPubSub,
  closeClusterPubSub,
  getClusterPubSubStatus,
  handleClusterMessage,
};
