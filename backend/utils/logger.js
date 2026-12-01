const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "refreshtoken",
  "jwt",
  "secret",
  "authorization",
  "ticket",
  "apikey",
  "heartrate",
  "spo2",
  "latitude",
  "longitude",
  "phonenumber",
  "phone",
  "nonce",
  "signature",
  "privatekey",
  "userid",
  "deviceid",
  "sessionid",
  "altitude",
  "altitudem",
  "gps",
  "coordinates",
  "location",
  "vitals",
  "biometrics",
  "lat",
  "lng",
  "lon",
  "long",
]);

const SENSITIVE_KEY_PATTERN =
  "(?:password|access[_-]?token|refresh[_-]?token|token|jwt|secret|client[_-]?secret|api[_-]?key|authorization|ticket|nonce|signature|private[_-]?key|user[_-]?id|device[_-]?id|session[_-]?id|latitude|longitude|lat|lng|lon|location|gps|coordinates|altitude|heart[_-]?rate|spo2|phone[_-]?number|phone)";

const keyPrefix = (keys, whitespace = String.raw`\s*`) =>
  String.raw`(?<![\w-])["']?${keys}["']?${whitespace}[:=]${whitespace}`;
const QUOTED_VALUE = String.raw`"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'`;
const quotedValuePattern = (keys) =>
  new RegExp(String.raw`(${keyPrefix(keys)})(${QUOTED_VALUE})`, "gi");
const AUTH_TOKEN = String.raw`[^\s"'&,;}]+`;
const AUTH_PARAM = String.raw`[\w-]+[ \t]*=[ \t]*(?:${QUOTED_VALUE}|${AUTH_TOKEN})`;
const AUTH_TOKEN68 = String.raw`[\w.~+/-]+=*(?=[ \t\r\n,;}&"']|$)`;

const SENSITIVE_PATTERNS = {
  query: /([?&](?:access[_-]?token|refresh[_-]?token|token|ticket|password|%70assword|api[_-]?key|client[_-]?secret|authorization|signature|nonce|code|user[_-]?id|device[_-]?id|session[_-]?id|latitude|longitude|lat|lng|lon|gps|location)=)([^&\s"']+)/gi,
  connection: /((?:mongodb(?:\+srv)?|redis):\/\/[^:/@\s]+:)[^@/\s]+(@)/gi,
  authorizationQuoted: quotedValuePattern("authorization"),
  authorizationPlain: new RegExp(
    String.raw`(${keyPrefix("authorization", String.raw`[ \t]*`)})` +
      String.raw`(?:Digest[ \t]+${AUTH_PARAM}(?:[ \t]*,[ \t]*${AUTH_PARAM})*` +
      String.raw`|[\w.-]+[ \t]+${AUTH_TOKEN68}|(?:(?:Bearer|Basic)[ \t]+)?${AUTH_TOKEN})`,
    "gi",
  ),
  quoted: quotedValuePattern(SENSITIVE_KEY_PATTERN),
  unquoted: new RegExp(String.raw`(${keyPrefix(SENSITIVE_KEY_PATTERN)})([^,"'\s}&]+)`, "gi"),
};

const redactQuoted = (_match, prefix, value) =>
  `${prefix}${value[0]}[REDACTED]${value[0]}`;

function sanitizeString(str) {
  if (typeof str !== "string") return str;
  let result = str;

  // Authorization must be handled before the generic matcher, which only sees one word.
  result = result.replace(SENSITIVE_PATTERNS.authorizationQuoted, redactQuoted);
  result = result.replace(SENSITIVE_PATTERNS.authorizationPlain, "$1[REDACTED]");
  result = result.replace(SENSITIVE_PATTERNS.quoted, redactQuoted);

  // Handle coordinate pairs and structured values before the unquoted matcher.
  result = result.replace(
    /((?<![\w-])["']?(?:location|coordinates|gps|vitals|biometrics)["']?\s*[:=]\s*)(?:\{[^}]*\}|\[[^\]]*\]|\([^)]*\)|-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?)/gi,
    "$1[REDACTED]",
  );
  result = result.replace(/(Bearer\s+)[^\s"']+/gi, "$1[REDACTED]");
  result = result.replace(SENSITIVE_PATTERNS.unquoted, "$1[REDACTED]");
  result = result.replace(SENSITIVE_PATTERNS.connection, "$1[REDACTED]$2");
  result = result.replace(SENSITIVE_PATTERNS.query, "$1[REDACTED]");

  return result;
}

function sanitizeValue(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return sanitizeString(value);
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeString(value.message),
      stack: sanitizeString(value.stack),
    };
  }
  if (typeof value === "object") {
    const sanitized = {};
    for (const [k, v] of Object.entries(value)) {
      const lower = k.toLowerCase();
      const normalized = lower.replace(/[_-]/g, "");
      if (
        SENSITIVE_KEYS.has(normalized) ||
        normalized.includes("password") ||
        normalized.includes("token") ||
        normalized.includes("secret") ||
        normalized.includes("ticket") ||
        normalized.includes("userid") ||
        normalized.includes("deviceid") ||
        normalized.includes("sessionid") ||
        normalized.includes("altitude") ||
        normalized.includes("coordinates") ||
        normalized.includes("latitude") ||
        normalized.includes("longitude") ||
        normalized.includes("heartrate") ||
        normalized.includes("spo2") ||
        normalized.includes("phone") ||
        normalized.includes("apikey") ||
        normalized === "lat" ||
        normalized === "lng" ||
        normalized === "lon" ||
        normalized === "long"
      ) {
        sanitized[k] = "[REDACTED]";
      } else {
        sanitized[k] = sanitizeValue(v);
      }
    }
    return sanitized;
  }
  return String(value);
}

function formatLog(level, msgOrObj, ...args) {
  const isProduction = process.env.NODE_ENV === "production";
  let message = "";
  let meta = {};

  if (typeof msgOrObj === "string") {
    message = sanitizeString(msgOrObj);
  } else if (msgOrObj instanceof Error) {
    message = sanitizeString(msgOrObj.message);
  } else if (typeof msgOrObj === "object" && msgOrObj !== null) {
    const sanitized = sanitizeValue(msgOrObj);
    if (sanitized.message) {
      message = sanitized.message;
      delete sanitized.message;
    }
    if (sanitized.url && !message) {
      message = sanitized.url;
      delete sanitized.url;
    }
    meta = { ...meta, ...sanitized };
  } else {
    message = String(msgOrObj);
  }

  if (args.length > 0) {
    for (const arg of args) {
      if (typeof arg === "object" && arg !== null) {
        meta = { ...meta, ...sanitizeValue(arg) };
      } else {
        message += (message ? " " : "") + sanitizeValue(arg);
      }
    }
  }

  if (isProduction) {
    const payload = {
      level,
      message: message || undefined,
      ...meta,
    };
    return JSON.stringify(payload);
  } else {
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
    return `[${level.toUpperCase()}] ${message}${metaStr}`;
  }
}

const logger = {
  info: (msg, ...args) => process.stdout.write(`${formatLog("info", msg, ...args)}\n`),
  warn: (msg, ...args) => process.stderr.write(`${formatLog("warn", msg, ...args)}\n`),
  error: (msg, ...args) => process.stderr.write(`${formatLog("error", msg, ...args)}\n`),
  debug: (msg, ...args) => {
    if (process.env.NODE_ENV !== "production") {
      process.stdout.write(`${formatLog("debug", msg, ...args)}\n`);
    }
  },
};

function installRedactedConsole() {
  const methods = {
    log: "info",
    info: "info",
    warn: "warn",
    error: "error",
    debug: "debug",
    trace: "error",
    dir: "info",
    table: "info",
    assert: "error",
  };
  const originals = new Map();
  const wrappers = new Map();

  for (const [method, level] of Object.entries(methods)) {
    const original = console[method];
    originals.set(method, original);
    const wrapper = (...args) => {
      let logArgs = args;
      if (method === "assert") {
        const [condition, ...assertionArgs] = args;
        if (condition) return;
        logArgs = assertionArgs.length > 0 ? assertionArgs : ["Assertion failed"];
      }
      const output = formatLog(level, logArgs[0], ...logArgs.slice(1));
      const stream = level === "warn" || level === "error" ? process.stderr : process.stdout;
      stream.write(`${output}\n`);
    };
    wrappers.set(method, wrapper);
    console[method] = wrapper;
  }

  return () => {
    for (const method of Object.keys(methods)) {
      if (console[method] === wrappers.get(method)) {
        console[method] = originals.get(method);
      }
    }
  };
}

logger.installRedactedConsole = installRedactedConsole;

module.exports = logger;
