import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import * as SQLite from "expo-sqlite";
import {
  LOCAL_RETENTION_MS,
  EMERGENCY_RETENTION_MS,
  MAX_EMERGENCY_SAMPLES,
  MAX_LOCAL_HISTORY_SAMPLES,
  splitTelemetrySeries,
} from "./telemetrySampleCodec";

const DATABASE_PREFIX = "fall-dossier-";
const KEY_PREFIX = "trailguard_fall_dossier_key_";
const databases = new Map();

async function openEncryptedDatabase(identity) {
  const identityHash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    identity,
  );
  const databaseName = `${DATABASE_PREFIX}${identityHash}.db`;
  const keyName = `${KEY_PREFIX}${identityHash}`;
  let keyHex = await SecureStore.getItemAsync(keyName);

  if (!keyHex) {
    const key = await Crypto.AESEncryptionKey.generate(256);
    keyHex = await key.encoded("hex");
    await SecureStore.setItemAsync(keyName, keyHex);
  }

  const database = await SQLite.openDatabaseAsync(databaseName);
  try {
    const cipher = await database.getFirstAsync("PRAGMA cipher_version");
    if (!cipher?.cipher_version) {
      throw new Error(
        "Encrypted telemetry storage is unavailable. Rebuild the app with SQLCipher enabled; Expo Go does not include SQLCipher.",
      );
    }

    await database.execAsync(`PRAGMA key = "x'${keyHex}'"`);
    await database.getFirstAsync("SELECT count(*) FROM sqlite_master");
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS telemetry_minute (
        timestamp_ms INTEGER PRIMARY KEY NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS telemetry_minute_timestamp
        ON telemetry_minute(timestamp_ms);
    `);
    await database.runAsync(
      "DELETE FROM telemetry_minute WHERE timestamp_ms < ?",
      Date.now() - LOCAL_RETENTION_MS,
    );

    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

function getDatabase(identity) {
  if (!identity) {
    throw new Error(
      "An authenticated user and selected device are required for local telemetry storage.",
    );
  }

  if (!databases.has(identity)) {
    const opening = openEncryptedDatabase(identity).catch((error) => {
      databases.delete(identity);
      throw error;
    });
    databases.set(identity, opening);
  }

  return databases.get(identity);
}

export async function prepareTelemetryStore(identity) {
  await getDatabase(identity);
}

export async function appendTelemetryMinute(identity, sample) {
  const database = await getDatabase(identity);
  if (!Array.isArray(sample)) {
    throw new Error("Invalid telemetry sample.");
  }
  const timestamp = sample[0];
  if (!Number.isFinite(timestamp)) {
    throw new Error("Invalid telemetry sample.");
  }

  await database.runAsync(
    "INSERT OR REPLACE INTO telemetry_minute (timestamp_ms, payload) VALUES (?, ?)",
    timestamp,
    JSON.stringify(sample),
  );
  await database.runAsync(
    "DELETE FROM telemetry_minute WHERE timestamp_ms < ?",
    Date.now() - LOCAL_RETENTION_MS,
  );
}

/**
 * Retrieve encrypted telemetry strictly bounded to the 6-hour emergency dossier window
 * (Invariant 2: max 6 hours / 360 samples).
 */
export async function getRecentTelemetry(identity, now = Date.now()) {
  const database = await getDatabase(identity);
  const rows = await database.getAllAsync(
    "SELECT payload FROM telemetry_minute WHERE timestamp_ms >= ? AND timestamp_ms <= ? ORDER BY timestamp_ms DESC LIMIT ?",
    now - EMERGENCY_RETENTION_MS,
    now,
    MAX_EMERGENCY_SAMPLES,
  );

  return rows.reverse().map((row) => JSON.parse(row.payload));
}

/**
 * Retrieve local-first encrypted telemetry for on-device History display (up to 7 days).
 */
export async function getLocalHistoryRange(
  identity,
  hours = 24,
  now = Date.now(),
) {
  if (!identity) {
    return { vitals: [], environment: [], locations: [], sampleCount: 0 };
  }

  const boundedHours = Math.min(Math.max(Number(hours) || 24, 1), 168);
  const sinceMs = now - boundedHours * 60 * 60 * 1000;
  const database = await getDatabase(identity);
  const rows = await database.getAllAsync(
    "SELECT payload FROM telemetry_minute WHERE timestamp_ms >= ? AND timestamp_ms <= ? ORDER BY timestamp_ms ASC LIMIT ?",
    sinceMs,
    now,
    MAX_LOCAL_HISTORY_SAMPLES,
  );

  const parsed = rows.map((row) => JSON.parse(row.payload));
  return splitTelemetrySeries(parsed, sinceMs, now);
}
