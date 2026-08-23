#!/usr/bin/env bash
#
# Restores the MongoDB database (running in the "zoheaca-mongo" Docker
# container, see docker-compose.yml) from a backup created by backup-db.sh.
# Uses mongorestore inside the container, so no local MongoDB tools need to
# be installed.
#
# Usage:
#   ./scripts/restore-db.sh <path-to-archive.gz> [--drop]
#
#   --drop   Drop each existing collection before restoring (clean restore).
#            Without this flag, restore merges into the existing database.

set -euo pipefail

CONTAINER_NAME="${MONGO_CONTAINER:-zoheaca-mongo}"
ARCHIVE_PATH="${1:-}"
DROP_FLAG="${2:-}"

if [ -z "$ARCHIVE_PATH" ]; then
  echo "Usage: $0 <path-to-archive.gz> [--drop]" >&2
  exit 1
fi

if [ ! -f "$ARCHIVE_PATH" ]; then
  echo "Error: archive not found at $ARCHIVE_PATH" >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker not found. This script restores via 'docker exec'." >&2
  exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
  echo "Error: container '$CONTAINER_NAME' is not running. Start it with 'docker compose up -d mongo'." >&2
  exit 1
fi

RESTORE_ARGS=(--archive --gzip)
if [ "$DROP_FLAG" = "--drop" ]; then
  RESTORE_ARGS+=(--drop)
fi

echo "Restoring database into container '$CONTAINER_NAME' from $ARCHIVE_PATH ..."
read -r -p "This will modify the target database. Continue? [y/N] " CONFIRM
if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
  echo "Aborted."
  exit 1
fi

docker exec -i "$CONTAINER_NAME" mongorestore "${RESTORE_ARGS[@]}" < "$ARCHIVE_PATH"

echo "Restore complete."
