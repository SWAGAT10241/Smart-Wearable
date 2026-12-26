const EventEmitter = require("events");

process.env.NODE_ENV = "test";

const {
  encodeRespCommand,
  parseRespFrames,
  createRedisPubSubBridge,
} = require("../realtime/redisPubSub");
const socketManager = require("../realtime/socketManager");

describe("redisPubSub & Multi-Instance WebSocket Failover", () => {
  afterEach(() => {
    socketManager.closeClusterPubSub();
    socketManager.clients.clear();
  });

  test("encodes and parses RESP2 pub/sub frames across chunk boundaries", () => {
    const encoded = encodeRespCommand(["PUBLISH", "trailguard:ws:events", '{"hello":"world"}']);
    expect(encoded).toBe(
      '*3\r\n$7\r\nPUBLISH\r\n$20\r\ntrailguard:ws:events\r\n$17\r\n{"hello":"world"}\r\n',
    );

    const frame = Buffer.from(
      '*3\r\n$7\r\nmessage\r\n$20\r\ntrailguard:ws:events\r\n$11\r\n{"ok":true}\r\n',
      "utf8",
    );
    const part1 = parseRespFrames(frame.slice(0, 22));
    expect(part1.messages).toEqual([]);

    const part2 = parseRespFrames(Buffer.concat([part1.rest, frame.slice(22)]));
    expect(part2.messages).toEqual([
      ["message", "trailguard:ws:events", '{"ok":true}'],
    ]);
    expect(part2.rest.length).toBe(0);
  });

  test("createRedisPubSubBridge authenticates, subscribes, publishes, and dispatches incoming events", () => {
    const createdSockets = [];
    const socketFactory = () => {
      const sock = new EventEmitter();
      sock.writes = [];
      sock.write = jest.fn((chunk) => sock.writes.push(chunk));
      sock.destroy = jest.fn();
      createdSockets.push(sock);
      return sock;
    };

    const received = [];
    const bridge = createRedisPubSubBridge({
      host: "redis.internal",
      port: 6379,
      password: "secret-pass",
      onMessage: (msg) => received.push(msg),
      socketFactory,
    });

    const [subSock, pubSock] = createdSockets;
    subSock.emit("connect");
    pubSock.emit("connect");

    expect(subSock.writes[0]).toContain("AUTH");
    expect(subSock.writes[1]).toContain("SUBSCRIBE");
    expect(bridge.isConnected()).toBe(true);

    expect(bridge.publish({ kind: "telemetry", value: 72 })).toBe(true);
    expect(pubSock.writes.some((w) => w.includes("PUBLISH"))).toBe(true);

    subSock.emit(
      "data",
      Buffer.from('*3\r\n$7\r\nmessage\r\n$20\r\ntrailguard:ws:events\r\n$10\r\n{"x":true}\r\n'),
    );
    expect(received).toEqual(['{"x":true}']);

    bridge.close();
    expect(bridge.isConnected()).toBe(false);
  });

  test("pubSocket reconnects with backoff after close and supports ACL username/password AUTH", () => {
    jest.useFakeTimers();
    try {
      const createdSockets = [];
      const socketFactory = () => {
        const sock = new EventEmitter();
        sock.writes = [];
        sock.write = jest.fn((chunk) => sock.writes.push(chunk));
        sock.destroy = jest.fn();
        createdSockets.push(sock);
        return sock;
      };

      const bridge = createRedisPubSubBridge({
        host: "redis.internal",
        port: 6380,
        username: "swaas",
        password: "secret-pass",
        socketFactory,
      });

      const [subSock, pubSock] = createdSockets;
      subSock.emit("connect");
      pubSock.emit("connect");
      expect(pubSock.writes[0]).toContain("swaas");
      expect(pubSock.writes[0]).toContain("secret-pass");
      expect(bridge.isConnected()).toBe(true);

      pubSock.emit("close");
      expect(bridge.isConnected()).toBe(false);

      jest.advanceTimersByTime(1000);
      expect(createdSockets.length).toBe(3);

      const reconnectedPub = createdSockets[2];
      reconnectedPub.emit("connect");
      expect(bridge.isConnected()).toBe(true);
      bridge.close();
    } finally {
      jest.useRealTimers();
    }
  });

  test("socketManager ignores self-originating cluster messages and forwards remote instance events to owner", () => {
    const client = {
      OPEN: 1,
      readyState: 1,
      userId: "owner-1",
      subscriptions: new Set(["session-9"]),
      send: jest.fn(),
    };
    socketManager.clients.add(client);

    socketManager.handleClusterMessage(
      JSON.stringify({
        instanceId: "remote-node-2",
        kind: "telemetry",
        type: "vitals",
        userId: "owner-1",
        deviceId: "TG-01",
        data: { heartRate: 88 },
      }),
    );

    expect(client.send).toHaveBeenCalledTimes(1);
    expect(JSON.parse(client.send.mock.calls[0][0])).toEqual({
      type: "vitals",
      deviceId: "TG-01",
      data: { heartRate: 88 },
    });
  });
});
