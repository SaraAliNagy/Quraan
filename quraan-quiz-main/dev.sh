#!/usr/bin/env bash
# ============================================================
# dev.sh — local development helper
#
# Usage:
#   ./dev.sh          start (build only changed layers)
#   ./dev.sh rebuild  force full rebuild of all images
#   ./dev.sh stop     stop all containers
#   ./dev.sh reset    stop + wipe database volumes
#   ./dev.sh logs     tail logs (all services)
#   ./dev.sh logs api tail logs for a specific service
# ============================================================

set -euo pipefail

# Ensure Docker daemon is running before doing anything
if ! docker info > /dev/null 2>&1; then
  echo "❌  Docker is not running."
  echo "    Open Docker Desktop and wait for it to start, then try again."
  exit 1
fi

COMPOSE="docker compose -f docker-compose.local.yml"

case "${1:-start}" in

  start)
    echo "▶  Starting local stack..."
    $COMPOSE up --build -d
    echo ""
    echo "✅  Running:"
    echo "    Web  →  http://localhost:3001"
    echo "    API  →  http://localhost:3000/api/v1"
    echo "    Docs →  http://localhost:3000/api/v1/docs"
    echo ""
    echo "    Login: +201000000001 / admin@local.test / Admin123!"
    echo ""
    echo "    Run  ./dev.sh logs  to follow logs"
    ;;

  rebuild)
    echo "🔨  Rebuilding all images from scratch..."
    $COMPOSE build --no-cache
    $COMPOSE up -d
    echo "✅  Done — http://localhost:3001"
    ;;

  stop)
    echo "⏹  Stopping containers..."
    $COMPOSE down
    echo "✅  Stopped."
    ;;

  reset)
    echo "🗑  Stopping containers and wiping database volumes..."
    $COMPOSE down -v
    echo "✅  Reset complete. Next start will re-seed from scratch."
    ;;

  logs)
    SERVICE="${2:-}"
    $COMPOSE logs -f $SERVICE
    ;;

  *)
    echo "Unknown command: ${1}"
    echo "Usage: ./dev.sh [start|rebuild|stop|reset|logs [service]]"
    exit 1
    ;;

esac
