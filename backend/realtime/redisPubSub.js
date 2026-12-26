const net = require("net");
const tlsModule = require("tls");

const RECONNECT_MIN_MS = 1000;
const RECONNECT_MAX_MS = 15000;
const MAX_FRAME_BUFFER_BYTES = 1024 * 1024; // 1 MiB guard against unbounded frame buffering

/**
 * Encode a Redis command array using RESP2 bulk strings.
 *
 * @param {Array<string|number>} args
 * @returns {string}
 */
function encodeRespCommand(args) {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const str = String(arg);
    const bytes = Buffer.byteLength(str, "utf8");
    out += `$${bytes}\r\n${str}\r\n`;
  }
  return out;
}

/**
 * Parse as many complete RESP2 frames as available from a Buffer.
 *
 * @param {Buffer} buffer
 * @returns {{ messages: any[], rest: Buffer }}
 */
function parseRespFrames(buffer) {
  const messages = [];
  let offset = 0;

  function parseAt(pos) {
    if (pos >= buffer.length) return null;
    const prefix = String.fromCharCode(buffer[pos]);
    const lineEnd = buffer.indexOf("\r\n", pos + 1);
    if (lineEnd === -1) return null;

    if (prefix === "+" || prefix === "-" || prefix === ":") {
      const line = buffer.slice(pos + 1, lineEnd).toString("utf8");
      const val =
        prefix === ":"
          ? Number(line)
          : prefix === "-"
            ? { error: line }
            : line;
      return { value: val, nextOffset: lineEnd + 2 };
    }

    if (prefix === "$") {
      const len = Number(buffer.slice(pos + 1, lineEnd).toString("utf8"));
      if (!Number.isFinite(len)) return null;
      if (len === -1) return { value: null, nextOffset: lineEnd + 2 };
      const bodyStart = lineEnd + 2;
      const bodyEnd = bodyStart + len;
      if (bodyEnd + 2 > buffer.length) return null;
      const str = buffer.slice(bodyStart, bodyEnd).toString("utf8");
      return { value: str, nextOffset: bodyEnd + 2 };
    }

    if (prefix === "*") {
      const count = Number(buffer.slice(pos + 1, lineEnd).toString("utf8"));
      if (!Number.isFinite(count)) return null;
      if (count === -1) return { value: null, nextOffset: lineEnd + 2 };
      const items = [];
      let cursor = lineEnd + 2;
      for (let i = 0; i < count; i += 1) {
        const parsed = parseAt(cursor);
        if (!parsed) return null;
        items.push(parsed.value);
        cursor = parsed.nextOffset;
      }
      return { value: items, nextOffset: cursor };
    }

    return { value: null, nextOffset: lineEnd + 2 };
  }

  while (offset < buffer.length) {
    const parsed = parseAt(offset);
    if (!parsed) break;
    messages.push(parsed.value);
    offset = parsed.nextOffset;
  }

  return {
    messages,
    rest: offset > 0 ? buffer.slice(offset) : buffer,
  };
}

/**
 * Zero-dependency RESP2 Redis Pub/Sub bridge so multiple Node backend instances
 * share real-time WebSocket broadcasts seamlessly without external client packages.
 */
function createRedisPubSubBridge({
  host,
  port = 6379,
  password = "",
  username = "",
  tls = false,
  channel = "trailguard:ws:events",
  onMessage,
  socketFactory,
} = {}) {
  if (!host) {
    return null;
  }

  const defaultSocketFactory = tls
    ? (opts) => tlsModule.connect({ ...opts, servername: opts.host })
    : (opts) => net.createConnection(opts);
  const openSocket = socketFactory || defaultSocketFactory;

  let closed = false;
  let subSocket = null;
  let pubSocket = null;
  let subConnected = false;
  let pubConnected = false;
  let subBuffer = Buffer.alloc(0);
  let subReconnectTimer = null;
  let pubReconnectTimer = null;
  let subRetryAttempt = 0;
  let pubRetryAttempt = 0;

  function writeAuth(socket) {
    if (username && password) {
      socket.write(encodeRespCommand(["AUTH", username, password]));
    } else if (password) {
      socket.write(encodeRespCommand(["AUTH", password]));
    }
  }

  function scheduleSubReconnect() {
    if (closed || subReconnectTimer) return;
    subRetryAttempt += 1;
    const delay = Math.min(
      RECONNECT_MIN_MS * Math.pow(2, subRetryAttempt - 1),
      RECONNECT_MAX_MS,
    );
    subReconnectTimer = setTimeout(() => {
      subReconnectTimer = null;
      connectSubscriber();
    }, delay);
    subReconnectTimer.unref?.();
  }

  function schedulePubReconnect() {
    if (closed || pubReconnectTimer) return;
    pubRetryAttempt += 1;
    const delay = Math.min(
      RECONNECT_MIN_MS * Math.pow(2, pubRetryAttempt - 1),
      RECONNECT_MAX_MS,
    );
    pubReconnectTimer = setTimeout(() => {
      pubReconnectTimer = null;
      connectPublisher();
    }, delay);
    pubReconnectTimer.unref?.();
  }

  function connectPublisher() {
    if (closed || pubSocket) return;
    const socket = openSocket({ host, port });
    pubSocket = socket;

    socket.on("connect", () => {
      pubConnected = true;
      pubRetryAttempt = 0;
      writeAuth(socket);
    });

    socket.on("data", () => {
      // Drain RESP responses for publisher socket
    });

    socket.on("error", (err) => {
      pubConnected = false;
      if (process.env.NODE_ENV !== "test") {
        console.warn("redis_pub_error", { errorType: err?.code || err?.name || "Error" });
      }
    });

    socket.on("close", () => {
      pubConnected = false;
      if (pubSocket === socket) {
        pubSocket = null;
      }
      schedulePubReconnect();
    });
  }

  function connectSubscriber() {
    if (closed || subSocket) return;
    const socket = openSocket({ host, port });
    subSocket = socket;
    subBuffer = Buffer.alloc(0);

    socket.on("connect", () => {
      subConnected = true;
      subRetryAttempt = 0;
      writeAuth(socket);
      socket.write(encodeRespCommand(["SUBSCRIBE", channel]));
    });

    socket.on("data", (chunk) => {
      if (subBuffer.length + chunk.length > MAX_FRAME_BUFFER_BYTES) {
        subBuffer = Buffer.alloc(0);
        if (process.env.NODE_ENV !== "test") {
          console.warn("redis_sub_buffer_overflow_reset");
        }
        socket.destroy?.();
        return;
      }
      subBuffer = Buffer.concat([subBuffer, chunk]);
      const { messages, rest } = parseRespFrames(subBuffer);
      subBuffer = rest;

      for (const frame of messages) {
        if (
          Array.isArray(frame) &&
          frame[0] === "message" &&
          frame[1] === channel &&
          typeof frame[2] === "string"
        ) {
          try {
            onMessage?.(frame[2]);
          } catch {
            // Isolate subscriber callback errors
          }
        }
      }
    });

    socket.on("error", (err) => {
      subConnected = false;
      if (process.env.NODE_ENV !== "test") {
        console.warn("redis_sub_error", { errorType: err?.code || err?.name || "Error" });
      }
    });

    socket.on("close", () => {
      subConnected = false;
      if (subSocket === socket) {
        subSocket = null;
      }
      scheduleSubReconnect();
    });
  }

  connectSubscriber();
  connectPublisher();

  function publish(payload) {
    if (closed) return false;
    if (!pubSocket || !pubConnected) {
      connectPublisher();
      return false;
    }
    try {
      const serialized = typeof payload === "string" ? payload : JSON.stringify(payload);
      pubSocket.write(encodeRespCommand(["PUBLISH", channel, serialized]));
      return true;
    } catch {
      return false;
    }
  }

  function isConnected() {
    return subConnected && pubConnected;
  }

  function close() {
    closed = true;
    if (subReconnectTimer) {
      clearTimeout(subReconnectTimer);
      subReconnectTimer = null;
    }
    if (pubReconnectTimer) {
      clearTimeout(pubReconnectTimer);
      pubReconnectTimer = null;
    }
    subSocket?.destroy?.();
    pubSocket?.destroy?.();
    subSocket = null;
    pubSocket = null;
    subConnected = false;
    pubConnected = false;
  }

  return {
    publish,
    isConnected,
    close,
  };
}

module.exports = {
  encodeRespCommand,
  parseRespFrames,
  createRedisPubSubBridge,
};
