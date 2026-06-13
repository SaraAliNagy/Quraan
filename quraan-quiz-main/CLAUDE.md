# Quraan Quiz — Operations

Production deployment notes. For day-to-day code conventions, read the source.

## Architecture

| Component | Image | Domain | Internal port |
|-----------|-------|--------|---------------|
| Web (Next.js) | `ghcr.io/<owner>/quraan-web` | `mizanalhofaz.com` (+ `www.` → 301 apex) | 3001 |
| API (NestJS) | `ghcr.io/<owner>/quraan-api` | `api.mizanalhofaz.com` | 3000 |
| MongoDB | `mongo:7.0` | internal only | 27017 |
| Redis | `redis:7-alpine` | internal only | 6379 |
| Nginx | `nginx:alpine` | public (80, 443) | — |
| Certbot | `certbot/certbot` | sidecar (12h renew loop) | — |
| Mongo backup | `mongo:7.0` | daily mongodump → `/var/backups/mongo`, 7-day retention | — |

Compose file: [docker-compose.prod.yml](docker-compose.prod.yml). Two bridge networks: `quraan-internal` (MongoDB, Redis, API, seeder, backup) and `quraan-external` (API, Web, Nginx).

## CI/CD

[.github/workflows/deploy.yml](.github/workflows/deploy.yml) — three jobs:

1. **`ci`** — runs on every push and PR. Lint, type-check, build, API tests.
2. **`build-and-push`** — runs only on push to `main`, needs `ci`. Cross-builds `linux/arm64` images via `docker buildx` + QEMU, pushes to GHCR with two tags: `latest` and `${{ github.sha }}`.
3. **`deploy`** — runs after `build-and-push`. SSHes into the Oracle VM and pipes [scripts/deploy.sh](scripts/deploy.sh) over stdin with the commit SHA as `$1`.

### GitHub Actions secrets

Set under Settings → Secrets and variables → Actions:

- `SSH_PRIVATE_KEY` — content of `~/.ssh/quraan_deploy` (the ed25519 private key)
- `SSH_HOST` — VM public IP or DNS
- `SSH_USER` — `deploy`
- `SSH_KNOWN_HOSTS` — output of `ssh-keyscan <VM_IP>`

App secrets are **not** stored in CI. They live in `/opt/quraan-quiz/.env` on the server.

## Server layout

```
/opt/quraan-quiz/
├── repo/                          # git clone, deploy.sh pulls main here
└── .env                           # chmod 600, owned by deploy:deploy
/var/backups/mongo/                # mongodump archives, 7-day retention
/etc/docker/daemon.json            # json-file log rotation (10m × 5 files)
/home/deploy/.ssh/authorized_keys  # contains the GHA deploy key public half
```

## Deploy flow ([scripts/deploy.sh](scripts/deploy.sh))

1. `git fetch && git reset --hard origin/main` in `/opt/quraan-quiz/repo`.
2. Tag current `:latest` images as `:previous` for rollback.
3. `docker pull` the new SHA-tagged images and re-tag as `:latest`.
4. Regenerate `docker/nginx/.htpasswd` from `SWAGGER_BASIC_AUTH_PASSWORD` in `.env`.
5. Run the `api-seed` one-shot container (idempotent upserts).
6. `docker compose up -d --no-deps api web` — only the app tier is recreated; Mongo, Redis, Nginx, backup, certbot keep running.
7. Reload nginx so any `docker/nginx/conf.d/*.conf` changes take effect.
8. Poll `quraan-api` container health for up to 90s.
9. If unhealthy: re-tag `:previous` as `:latest`, recreate containers, exit 1.

## Manual operations

### View logs
```bash
ssh deploy@<VM>
cd /opt/quraan-quiz/repo
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml logs -f api
```

### Manual rollback (without re-running CI)
```bash
ssh deploy@<VM>
cd /opt/quraan-quiz/repo
docker tag ghcr.io/<owner>/quraan-api:previous ghcr.io/<owner>/quraan-api:latest
docker tag ghcr.io/<owner>/quraan-web:previous ghcr.io/<owner>/quraan-web:latest
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml up -d --no-deps api web
```

### Re-run seeder ad-hoc
```bash
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml run --rm api-seed
```

### Verify cert expiry
```bash
openssl s_client -connect mizanalhofaz.com:443 -servername mizanalhofaz.com </dev/null 2>/dev/null | openssl x509 -noout -dates
openssl s_client -connect api.mizanalhofaz.com:443 -servername api.mizanalhofaz.com </dev/null 2>/dev/null | openssl x509 -noout -dates
```

### Force cert renewal (dry-run)
```bash
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml exec certbot certbot renew --dry-run
```

### Restore from backup
```bash
ssh deploy@<VM>
ls -la /var/backups/mongo/
# Pick a dump archive, then:
docker run --rm -i --network quraan-internal -v /var/backups/mongo:/backups mongo:7.0 \
  mongorestore --uri="mongodb://<MONGO_ROOT_USERNAME>:<MONGO_ROOT_PASSWORD>@mongodb:27017/?authSource=admin" \
               --gzip --archive=/backups/dump-YYYYMMDD-HHMMSS.gz --drop
```

## Critical paths to know

- API healthcheck route: `/health` (excluded from the `/api/v1` prefix — see [apps/api/src/main.ts](apps/api/src/main.ts))
- Seeder entry: `dist/seeder/seeder.js` (compiled from [apps/api/src/seeder/seeder.ts](apps/api/src/seeder/seeder.ts))
- Seeder env vars: `SEED_ADMIN_PHONE`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME` — see [apps/api/src/config/configuration.ts:115](apps/api/src/config/configuration.ts#L115). `SEED_ADMIN_NAME` defaults to `Super Admin`; the other three are all required and the super-admin upsert is skipped if any is missing.
- Swagger location: `/api/v1/docs` (basic-auth gated in [docker/nginx/conf.d/api.conf](docker/nginx/conf.d/api.conf), credentials in `docker/nginx/.htpasswd`)

## Gotchas

- **Oracle VCN Security List ≠ host firewall.** Open 22/80/443 in *both* the Oracle Cloud console (VCN Security List) and `ufw` on the host. UFW alone is not enough.
- **ARM64 images.** Always-Free Ampere is ARM64. Don't push `linux/amd64` images — the buildx job in CI is explicit about `linux/arm64`.
- **`docker/nginx/.htpasswd`** is generated by the deploy script. Never commit a real one; an empty file would cause `auth_basic` to 401 every request to `/api/v1/docs`.
- **First deploy** has no `:previous` to roll back to. Be extra careful with the very first deploy — bring services up manually and verify before relying on auto-rollback.
- **Seeder is heavyweight** (2500 mock questions). It runs as a one-shot `api-seed` service and the main `api` waits for `service_completed_successfully`. Even though upserts are idempotent, repeat runs still hit Mongo 2500+ times.
