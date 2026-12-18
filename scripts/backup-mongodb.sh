#!/usr/bin/env bash
# Creates a compressed, timestamped MongoDB backup archive for disaster recovery.
# Requires MONGODB_URI (or defaults cleanly for local Compose) and keeps all prior archives intact.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups/mongodb}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE_PATH="${BACKUP_DIR}/trailguard-${TIMESTAMP}.archive.gz"

if ! command -v mongodump >/dev/null 2>&1; then
  echo "Error: mongodump is not installed or not on PATH." >&2
  exit 1
fi

URI="${MONGODB_URI:-}"
if [ -z "$URI" ]; then
  echo "Error: MONGODB_URI must be set before running backup-mongodb.sh." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

echo "Starting compressed MongoDB backup -> ${ARCHIVE_PATH}"
mongodump --uri="$URI" --gzip --archive="$ARCHIVE_PATH"

if [ ! -s "$ARCHIVE_PATH" ]; then
  echo "Error: backup archive was empty or missing." >&2
  exit 1
fi

if command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "$ARCHIVE_PATH" > "${ARCHIVE_PATH}.sha256"
elif command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$ARCHIVE_PATH" > "${ARCHIVE_PATH}.sha256"
fi

echo "Backup completed successfully: ${ARCHIVE_PATH}"
