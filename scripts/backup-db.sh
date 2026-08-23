#!/usr/bin/env bash
#
# Backs up the MongoDB database running in the "zoheaca-mongo" Docker
# container (see docker-compose.yml). Uses mongodump inside the container,
# so no local MongoDB tools need to be installed.
#
# Usage:
#   ./scripts/backup-db.sh [output-dir]
#
# Output:
#   Creates a timestamped archive under backups/ (default) or the given dir,
#   e.g. backups/zoheaca-20260807-153000.gz

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
OUTPUT_DIR="${1:-$ROOT_DIR/backups}"
CONTAINER_NAME="${MONGO_CONTAINER:-zoheaca-mongo}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker not found. This script backs up the Mongo container via 'docker exec'." >&2
  exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER_NAME"; then
  echo "Error: container '$CONTAINER_NAME' is not running. Start it with 'docker compose up -d mongo'." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE_PATH="$OUTPUT_DIR/zoheaca-${TIMESTAMP}.gz"

echo "Backing up database from container '$CONTAINER_NAME' to $ARCHIVE_PATH ..."
docker exec "$CONTAINER_NAME" mongodump --archive --gzip > "$ARCHIVE_PATH"

echo "Backup complete: $ARCHIVE_PATH"
