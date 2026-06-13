#!/usr/bin/env bash
# ============================================================================
# Quraan Quiz — production deploy script (runs ON the server, as `deploy`)
# ----------------------------------------------------------------------------
# Invoked by GitHub Actions over SSH:
#     ssh deploy@<host> 'bash -s' < scripts/deploy.sh <git-sha>
#
# Behavior:
#   1. Pulls latest main into /opt/quraan-quiz/repo (compose + nginx confs).
#   2. Snapshots current api/web images as :previous for rollback.
#   3. Pulls new images for the given SHA from GHCR, tags as :latest.
#   4. Regenerates docker/nginx/.htpasswd from .env.
#   5. Recreates api + web containers only; mongo/redis/nginx keep running.
#   6. Polls the api health endpoint via docker inspect for up to 90s.
#   7. On failure, retags :previous as :latest and restarts. Exits non-zero
#      so the CI run goes red but the site stays up.
# ============================================================================

set -euo pipefail

GIT_SHA="${1:-}"
if [[ -z "$GIT_SHA" ]]; then
  echo "[deploy] usage: deploy.sh <git-sha>"
  exit 64
fi

REPO_DIR="/opt/quraan-quiz/repo"
ENV_FILE="/opt/quraan-quiz/.env"
COMPOSE="docker compose --env-file ${ENV_FILE} -f docker-compose.prod.yml"
HTPASSWD_FILE="docker/nginx/.htpasswd"
HEALTH_TIMEOUT=90
HEALTH_INTERVAL=3

log() { echo "[deploy] $*"; }

log "Starting deploy of ${GIT_SHA:0:7}"

# ── 1. Update the working tree ───────────────────────────────────────────
cd "${REPO_DIR}"
log "Fetching latest main..."
git fetch origin main
git reset --hard "origin/main"

# Load .env so DOCKER_REGISTRY and SWAGGER_BASIC_AUTH_PASSWORD are available
# Use grep+export instead of `source` so unquoted special chars (e.g. @ in SMTP
# usernames) don't get interpreted as shell commands.
while IFS= read -r line || [[ -n "$line" ]]; do
  # Skip blank lines and comments
  [[ -z "$line" || "$line" == \#* ]] && continue
  # Skip lines that don't look like KEY=VALUE
  [[ "$line" != *=* ]] && continue
  key="${line%%=*}"
  value="${line#*=}"
  # Strip surrounding quotes if present
  value="${value%\"}"
  value="${value#\"}"
  value="${value%\'}"
  value="${value#\'}"
  export "$key=$value"
done < "${ENV_FILE}"

API_IMAGE="${DOCKER_REGISTRY}/quraan-api"
WEB_IMAGE="${DOCKER_REGISTRY}/quraan-web"

# ── 2. Tag currently-running images as :previous (for rollback) ──────────
log "Snapshotting current images as :previous..."
docker tag "${API_IMAGE}:latest" "${API_IMAGE}:previous" 2>/dev/null || log "  (no existing api:latest — first deploy?)"
docker tag "${WEB_IMAGE}:latest" "${WEB_IMAGE}:previous" 2>/dev/null || log "  (no existing web:latest — first deploy?)"

# ── 3. Pull new images (by SHA) and tag as :latest ───────────────────────
log "Pulling api:${GIT_SHA:0:7} and web:${GIT_SHA:0:7}..."
docker pull "${API_IMAGE}:${GIT_SHA}"
docker pull "${WEB_IMAGE}:${GIT_SHA}"
docker tag  "${API_IMAGE}:${GIT_SHA}" "${API_IMAGE}:latest"
docker tag  "${WEB_IMAGE}:${GIT_SHA}" "${WEB_IMAGE}:latest"

# ── 4. Generate nginx basic-auth file from .env ──────────────────────────
if [[ -n "${SWAGGER_BASIC_AUTH_PASSWORD:-}" ]]; then
  log "Regenerating ${HTPASSWD_FILE}..."
  # htpasswd from apache2-utils on host (installed in Phase 2)
  htpasswd -nbB "admin" "${SWAGGER_BASIC_AUTH_PASSWORD}" > "${HTPASSWD_FILE}"
else
  log "SWAGGER_BASIC_AUTH_PASSWORD not set — leaving ${HTPASSWD_FILE} untouched"
  # Ensure it at least exists so the nginx bind mount doesn't fail
  [[ -f "${HTPASSWD_FILE}" ]] || touch "${HTPASSWD_FILE}"
fi

# ── 5. Run the one-shot seeder (idempotent) then recreate app containers ─
log "Running api-seed (idempotent upserts)..."
$COMPOSE up --no-deps --abort-on-container-exit api-seed || {
  log "Seeder exited non-zero — aborting deploy"
  exit 1
}

log "Recreating api + web..."
$COMPOSE up -d --no-deps api web
# Reload nginx (cheaper than restart) in case conf changed in this commit
$COMPOSE exec -T nginx nginx -s reload 2>/dev/null || $COMPOSE up -d --no-deps nginx

# ── 6. Wait for api health ──────────────────────────────────────────────
log "Waiting up to ${HEALTH_TIMEOUT}s for api health..."
elapsed=0
healthy=0
while (( elapsed < HEALTH_TIMEOUT )); do
  status=$(docker inspect --format '{{.State.Health.Status}}' quraan-api 2>/dev/null || echo "missing")
  if [[ "${status}" == "healthy" ]]; then
    healthy=1
    break
  fi
  sleep ${HEALTH_INTERVAL}
  elapsed=$((elapsed + HEALTH_INTERVAL))
done

# ── 7. Rollback on failure ──────────────────────────────────────────────
if (( healthy == 0 )); then
  log "API did not become healthy in ${HEALTH_TIMEOUT}s — rolling back to :previous"
  if docker image inspect "${API_IMAGE}:previous" >/dev/null 2>&1; then
    docker tag "${API_IMAGE}:previous" "${API_IMAGE}:latest"
    docker tag "${WEB_IMAGE}:previous" "${WEB_IMAGE}:latest"
    $COMPOSE up -d --no-deps api web
    log "Rollback complete. Site is back on the previous images. Exiting 1 so CI fails."
  else
    log "No :previous image to roll back to. Site may be broken."
  fi
  exit 1
fi

# ── 8. Cleanup ──────────────────────────────────────────────────────────
log "Deploy successful. Pruning dangling images."
docker image prune -f >/dev/null
log "Done."
