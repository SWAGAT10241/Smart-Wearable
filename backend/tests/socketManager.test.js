process.env.NODE_ENV = "test";

const EventEmitter = require("events");
const webSocketTicketService = require("../services/webSocketTicketService");
const {
  clients,
  broadcast,
  initWebSocket,
  authenticateConnection,
  shouldDeliverToClient,
  hasQueryCredentials,
} = require("../realtime/socketManager");

jest.mock("../services/webSocketTicketService");

function createMockSocket() {
  const ws = new EventEmitter();
  ws.OPEN = 1;
  ws.readyState = 1;
  ws.close = jest.fn(() => {
    ws.readyState = 3;
  });
  ws.send = jest.fn();
  return ws;
}

describe("WebSocket Security & Scoped Delivery (socketManager)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clients.clear();
  });

  test("rejects connections carrying credentials in URL query string (fail closed)", async () => {
    const ws = createMockSocket();

    expect(hasQueryCredentials("/live?token=secret-jwt")).toBe(true);
    expect(hasQueryCredentials("/live?ticket=abc123")).toBe(true);
    expect(hasQueryCredentials("/live")).toBe(false);

    const ok = await authenticateConnection(ws, {
      url: "/live?token=leaked-jwt",
      headers: { "sec-websocket-protocol": "trailguard, ticket.valid" },
    });

    expect(ok).toBe(false);
    expect(ws.close).toHaveBeenCalledWith(4001, "Credentials in URL query are prohibited");
    expect(webSocketTicketService.consumeTicket).not.toHaveBeenCalled();
  });

  test("rejects unauthenticated connections missing ticket subprotocol (fail closed)", async () => {
    const ws = createMockSocket();

    const ok = await authenticateConnection(ws, {
      url: "/live",
      headers: { "sec-websocket-protocol": "trailguard" },
    });

    expect(ok).toBe(false);
    expect(ws.close).toHaveBeenCalledWith(4001, "Authentication required");
    expect(webSocketTicketService.consumeTicket).not.toHaveBeenCalled();
  });

  test("rejects connections with invalid or expired ticket", async () => {
    const ws = createMockSocket();
    webSocketTicketService.consumeTicket.mockResolvedValue(null);

    const ok = await authenticateConnection(ws, {
      url: "/live",
      headers: { "sec-websocket-protocol": "trailguard, ticket.expired-123" },
    });

    expect(ok).toBe(false);
    expect(webSocketTicketService.consumeTicket).toHaveBeenCalledWith("expired-123");
    expect(ws.close).toHaveBeenCalledWith(4001, "Invalid or expired ticket");
  });

  test("rejects connection if ticket verification throws", async () => {
    const ws = createMockSocket();
    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    webSocketTicketService.consumeTicket.mockRejectedValue(new Error("DB timeout"));

    const ok = await authenticateConnection(ws, {
      url: "/live",
      headers: { "sec-websocket-protocol": "trailguard, ticket.abc" },
    });

    expect(ok).toBe(false);
    expect(ws.close).toHaveBeenCalledWith(4001, "Authentication error");
    errSpy.mockRestore();
  });

  test("accepts valid single-use ticket and assigns userId and role", async () => {
    const ws = createMockSocket();
    webSocketTicketService.consumeTicket.mockResolvedValue({
      userId: "user-123",
      role: "citizen",
    });

    const ok = await authenticateConnection(ws, {
      url: "/live",
      headers: { "sec-websocket-protocol": "trailguard, ticket.good-ticket" },
    });

    expect(ok).toBe(true);
    expect(ws.userId).toBe("user-123");
    expect(ws.role).toBe("citizen");
    expect(ws.close).not.toHaveBeenCalled();
  });

  test("broadcast delivers owner-scoped telemetry strictly to owning user sockets", () => {
    const ownerSocket = createMockSocket();
    ownerSocket.userId = "user-owner";
    ownerSocket.role = "citizen";

    const otherCitizenSocket = createMockSocket();
    otherCitizenSocket.userId = "user-other";
    otherCitizenSocket.role = "citizen";

    const unauthSocket = createMockSocket();

    clients.add(ownerSocket);
    clients.add(otherCitizenSocket);
    clients.add(unauthSocket);

    broadcast(
      {
        type: "vitals",
        deviceId: "DEV-01",
        data: { heartRate: 78, spo2: 98, userId: "user-owner" },
      },
      { userId: "user-owner" },
    );

    expect(ownerSocket.send).toHaveBeenCalledTimes(1);
    expect(otherCitizenSocket.send).not.toHaveBeenCalled();
    expect(unauthSocket.send).not.toHaveBeenCalled();
  });

  test("broadcast fails closed when telemetry message has no target userId", () => {
    const socket = createMockSocket();
    socket.userId = "user-owner";
    socket.role = "citizen";
    clients.add(socket);

    broadcast({
      type: "location",
      deviceId: "DEV-01",
      data: { latitude: 45.8, longitude: 6.8 },
    });

    expect(socket.send).not.toHaveBeenCalled();
  });

  test("emergency_session_created goes only to rescue roles and owner, never unrelated citizens", () => {
    const ownerSocket = createMockSocket();
    ownerSocket.userId = "user-owner";
    ownerSocket.role = "citizen";

    const bystanderCitizen = createMockSocket();
    bystanderCitizen.userId = "user-bystander";
    bystanderCitizen.role = "citizen";

    const responderSocket = createMockSocket();
    responderSocket.userId = "user-responder";
    responderSocket.role = "responder";

    clients.add(ownerSocket);
    clients.add(bystanderCitizen);
    clients.add(responderSocket);

    broadcast(
      {
        type: "emergency_session_created",
        data: { sessionId: "sess-1" },
      },
      { userId: "user-owner" },
    );

    expect(ownerSocket.send).toHaveBeenCalledTimes(1);
    expect(responderSocket.send).toHaveBeenCalledTimes(1);
    expect(bystanderCitizen.send).not.toHaveBeenCalled();
  });

  test("shouldDeliverToClient rejects session-scoped message unless subscribed or owner", () => {
    const responder = createMockSocket();
    responder.userId = "resp-1";
    responder.role = "responder";
    responder.subscribedSessions = new Set(["sess-abc"]);

    const otherResponder = createMockSocket();
    otherResponder.userId = "resp-2";
    otherResponder.role = "responder";
    otherResponder.subscribedSessions = new Set();

    expect(
      shouldDeliverToClient(responder, {
        type: "session_update",
        sessionId: "sess-abc",
      }),
    ).toBe(true);

    expect(
      shouldDeliverToClient(otherResponder, {
        type: "session_update",
        sessionId: "sess-abc",
      }),
    ).toBe(false);
  });

  test("initWebSocket returns server configured on /live path", () => {
    const mockHttpServer = new EventEmitter();
    const wss = initWebSocket(mockHttpServer);
    expect(wss.options.path).toBe("/live");
    wss.close();
  });
});
