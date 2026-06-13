# Quraan Quiz — Production Deployment Roadmap

> Step-by-step setup from a blank Oracle VM to a green CI/CD pipeline. For day-to-day operations on the live system, see [CLAUDE.md](../CLAUDE.md).

## Status

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Generate secrets | ✅ |
| 2 | Provision the Oracle VM | ✅ |
| 3 | Server `.env` + DNS records | ✅ |
| 4 | First manual deploy (TLS + stack up) | ✅ |
| 5 | CI/CD wiring + first push round-trip | ✅ |
| 6 | Operational verification | ✅ (backup restore test pending 24 h cycle) |

Live: **https://mizanalhofaz.com** • **https://api.mizanalhofaz.com**

---

## Target architecture

```
Internet → Oracle VM (Ubuntu, ARM64)
            └── nginx:80,443 (public)
                  ├─ mizanalhofaz.com (+ www. → 301 apex)  → web:3001   (Next.js standalone)
                  └─ api.mizanalhofaz.com                  → api:3000   (NestJS)
                                                                 ├─ mongodb:27017   (internal network only)
                                                                 └─ redis:6379      (internal network only)
            └── certbot          (sidecar, renews every 12 h via nginx webroot)
            └── mongo-backup     (cron sidecar → /var/backups/mongo, 7-day retention)
```

Two docker networks: `<project>-internal` (Mongo, Redis, API, seeder, backup) and `<project>-external` (API, Web, Nginx). DBs are unreachable from the host network or the public internet.

CI/CD: every push to `main` → lint/test/build → cross-build `linux/arm64` images via `docker buildx` + QEMU → push to GHCR → SSH into the VM → `scripts/deploy.sh` swaps to the new images with automatic rollback on failed health check.

---

## Prerequisites

- Oracle Cloud VM provisioned (Ubuntu 22.04+, ARM64 / Always-Free Ampere works).
- A domain you control DNS for. Confirm the registrar has no "parking" / "URL redirect" rows that will override A records.
- Account-owner access (or contact) to open ports in the Oracle Cloud VCN security list.
- GitHub repo with the codebase + admin access to add Secrets and create environments.

---

## Phase 1 — Generate secrets locally

Save to a gitignored file (e.g. `secrets.txt`); never commit.

```bash
echo "MONGO_ROOT_PASSWORD=$(openssl rand -base64 32 | tr -d '/+=' | head -c 32)"
echo "REDIS_PASSWORD=$(openssl rand -base64 32 | tr -d '/+=' | head -c 32)"
echo "JWT_SECRET=$(openssl rand -base64 48)"
echo "JWT_REFRESH_SECRET=$(openssl rand -base64 48)"
echo "SEED_ADMIN_PASSWORD=$(openssl rand -base64 16 | tr -d '/+=' | head -c 16)"
echo "SWAGGER_BASIC_AUTH_PASSWORD=$(openssl rand -base64 16 | tr -d '/+=' | head -c 16)"
```

You'll also need a real **admin phone in E.164** format (e.g. `+201234567890`) — login in this app is by phone, and the seeder uses this to upsert the super-admin user.

---

## Phase 2 — Provision the Oracle VM

SSH in as the initial user the cloud provider gave you.

### 2.1 Base packages + swap

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y ca-certificates curl gnupg ufw fail2ban apache2-utils

# 4 GB swap (the seeder briefly spikes memory inserting 2500 mock questions)
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 2.2 Install Docker Engine + log rotation

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Cap container logs to prevent /var/lib/docker from filling
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "5" } }
EOF
sudo systemctl restart docker
```

### 2.3 Create `deploy` user + dedicated SSH key

```bash
# On the server
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG docker deploy
sudo mkdir -p /home/deploy/.ssh && sudo chmod 700 /home/deploy/.ssh
sudo touch /home/deploy/.ssh/authorized_keys && sudo chmod 600 /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
```

```bash
# On your laptop — generate a no-passphrase key for CI to use
ssh-keygen -t ed25519 -C "github-actions-quraan-quiz" -f ~/.ssh/quraan_deploy -N ""
cat ~/.ssh/quraan_deploy.pub      # paste into authorized_keys on the server
```

Test from the laptop:
```bash
ssh -i ~/.ssh/quraan_deploy deploy@<VM_IP>   # should log in, no prompts
# Inside, confirm: id  →  groups=... docker ...
```

### 2.4 Firewall — both layers

```bash
# Host (Ubuntu / UFW)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

**Oracle Cloud VCN Security List** (often missed — UFW alone is not enough):
- Console → Networking → VCNs → your VCN → Security Lists → Default Security List.
- Add ingress rules from `0.0.0.0/0` for **22, 80, 443/TCP**. Confirm 22 isn't already restricted to a /32.

Verify from your laptop:
```bash
curl --connect-timeout 8 -v http://<VM_IP>:80    # expect: "Connection refused" (firewall open, nothing listening yet)
```

### 2.5 Server directories + private-repo clone via GitHub deploy key

```bash
sudo mkdir -p /opt/quraan-quiz /var/backups/mongo
sudo chown -R deploy:deploy /opt/quraan-quiz /var/backups/mongo
```

Switch to the deploy user and create a **read-only deploy key** for the repo:
```bash
sudo -iu deploy
ssh-keygen -t ed25519 -C "deploy@oracle for quraan-quiz" -f ~/.ssh/github_deploy -N ""
cat >> ~/.ssh/config <<'EOF'
Host github.com
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts
cat ~/.ssh/github_deploy.pub      # add this to the repo's Settings → Deploy keys (UNCHECKED write access)
```

Then clone:
```bash
ssh -T git@github.com             # expect: "Hi <repo>! You've successfully authenticated..."
git clone git@github.com:<OWNER>/quraan-quiz.git /opt/quraan-quiz/repo
```

---

## Phase 3 — Server `.env` + DNS

### 3.1 Write `/opt/quraan-quiz/.env`

```bash
sudo -iu deploy
cp /opt/quraan-quiz/repo/.env.production.example /opt/quraan-quiz/.env
chmod 600 /opt/quraan-quiz/.env
nano /opt/quraan-quiz/.env
```

Fill in the eight fields below. Everything else in the template is already correct.

| Field | Value | Source |
|-------|-------|--------|
| `DOCKER_REGISTRY` | `ghcr.io/<owner>` (**lowercase**) | GitHub org/user, lowercased |
| `MONGO_ROOT_PASSWORD` | strong random | `secrets.txt` |
| `REDIS_PASSWORD` | strong random | `secrets.txt` |
| `JWT_SECRET` | ≥ 48 chars | `secrets.txt` |
| `JWT_REFRESH_SECRET` | ≥ 48 chars | `secrets.txt` |
| `SEED_ADMIN_PHONE` | E.164, e.g. `+201234567890` | choose |
| `SEED_ADMIN_PASSWORD` | strong random | `secrets.txt` |
| `SWAGGER_BASIC_AUTH_PASSWORD` | strong random | `secrets.txt` |

**Quote any value that contains whitespace** (e.g. `SEED_ADMIN_NAME="Super Admin"`). Both bash `source` and docker compose strip the quotes on parse, so a single quoted form works for every consumer.

### 3.2 DNS — three A records

| Type | Host | Value |
|------|------|-------|
| A | `@` (apex) | `<VM_IP>` |
| A | `www` | `<VM_IP>` |
| A | `api` | `<VM_IP>` |

TTL 300 is fine. Verify from your laptop **against Google DNS** (avoids stale local caches):
```bash
nslookup mizanalhofaz.com 8.8.8.8        # must return <VM_IP>, NOT a parking IP like 198.54.117.x
nslookup www.mizanalhofaz.com 8.8.8.8
nslookup api.mizanalhofaz.com 8.8.8.8
```

If a parking IP comes back, the registrar still has "Parking" / "URL Redirect" mode active — those silently override A records.

---

## Phase 4 — First manual deploy

### 4.1 Bootstrap Let's Encrypt certs

Two `--standalone` cert issuances. Port 80 must be free (nginx isn't up yet). Mount the **compose-project-prefixed** volumes (`repo_certbot_certs`, `repo_certbot_webroot`) so compose finds the data when it starts nginx later — compose creates a `<dirname>_volname` for every named volume in the YAML.

```bash
EMAIL="you@example.com"
PREFIX="repo"   # docker-compose project name = parent dir of the compose file. Here: /opt/quraan-quiz/repo

# Cert 1: apex + www
docker run --rm -it -p 80:80 \
  -v ${PREFIX}_certbot_certs:/etc/letsencrypt \
  -v ${PREFIX}_certbot_webroot:/var/www/certbot \
  certbot/certbot certonly --standalone \
  --email "$EMAIL" --agree-tos --no-eff-email \
  -d mizanalhofaz.com -d www.mizanalhofaz.com

# Cert 2: api
docker run --rm -it -p 80:80 \
  -v ${PREFIX}_certbot_certs:/etc/letsencrypt \
  -v ${PREFIX}_certbot_webroot:/var/www/certbot \
  certbot/certbot certonly --standalone \
  --email "$EMAIL" --agree-tos --no-eff-email \
  -d api.mizanalhofaz.com
```

### 4.2 Generate the nginx `.htpasswd` (Swagger basic-auth)

```bash
cd /opt/quraan-quiz/repo
set -a; source /opt/quraan-quiz/.env; set +a
htpasswd -nbB admin "$SWAGGER_BASIC_AUTH_PASSWORD" > docker/nginx/.htpasswd
```

### 4.3 Build the two app images on the ARM box

```bash
docker build -t "${DOCKER_REGISTRY}/quraan-api:latest" -f apps/api/Dockerfile .
docker build \
  --build-arg NEXT_PUBLIC_API_URL="$NEXT_PUBLIC_API_URL" \
  -t "${DOCKER_REGISTRY}/quraan-web:latest" \
  -f apps/web/Dockerfile .
```

Times: ~5–10 min API, ~10–15 min web. The web build is heavy — if you can, push from CI first (Phase 5) instead and pull on the server.

### 4.4 Bring the stack up

```bash
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml up -d
sleep 30
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml ps
```

Order of operations once `up` is called: mongodb (healthy 60s) → redis → `api-seed` one-shot (inserts admin + 2500 questions, exits) → api → web → nginx + certbot + mongo-backup. Final state should be: all 6 long-running services `(healthy)` + `api-seed` exited 0 + `mongo-backup`/`certbot` `Up` (no healthcheck).

### 4.5 Switch cert renewal from `standalone` to `webroot`

Standalone mode worked for bootstrap because port 80 was free. Now that nginx owns port 80, the saved renewal config will fail unless we switch it to webroot mode — nginx already serves `/.well-known/acme-challenge/` from the same `certbot_webroot` volume.

```bash
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml exec -T certbot sh -c '
for f in /etc/letsencrypt/renewal/*.conf; do
  sed -i "s|^authenticator = standalone\$|authenticator = webroot|" "$f"
  grep -q "^webroot_path" "$f" || sed -i "/^authenticator = webroot/a webroot_path = /var/www/certbot," "$f"
done
'
docker compose --env-file /opt/quraan-quiz/.env -f docker-compose.prod.yml exec certbot certbot renew --dry-run
```

The dry-run must report "Congratulations, all simulated renewals succeeded" for **both** certs. The 12-hour-loop sidecar will pick up the new config automatically.

### 4.6 Verify

From your laptop:
```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://api.mizanalhofaz.com/health         # 200
curl -sS -o /dev/null -w "%{http_code}\n" -L https://mizanalhofaz.com                 # 200 (after i18n redirect)
curl -sS -o /dev/null -w "%{http_code}\n" https://www.mizanalhofaz.com                # 301
curl -sS -o /dev/null -w "%{http_code}\n" https://api.mizanalhofaz.com/api/v1/docs    # 401
curl -sS -o /dev/null -w "%{http_code}\n" http://mizanalhofaz.com                     # 301 (HTTP→HTTPS)
```

In a browser: log into https://mizanalhofaz.com with `SEED_ADMIN_PHONE` / `SEED_ADMIN_PASSWORD`. Confirm the dashboard loads.

---

## Phase 5 — Wire CI/CD

### 5.1 Repository Secrets

Settings → Secrets and variables → Actions → "New repository secret":

| Name | Value |
|------|-------|
| `SSH_HOST` | VM public IP |
| `SSH_USER` | `deploy` |
| `SSH_PRIVATE_KEY` | full contents of `~/.ssh/quraan_deploy` (no `.pub`) |
| `SSH_KNOWN_HOSTS` | output of `ssh-keyscan <VM_IP>` |

### 5.2 Production environment with a required reviewer

Settings → Environments → "New environment" → `production` (must match the workflow's `environment:` value):
- Check **Required reviewers** → add yourself.

This is what keeps the first CI-driven deploy from running before you're ready, and is a sensible production safeguard long-term.

### 5.3 Let the deploy user pull from GHCR

GHCR packages inherit the repo's visibility — for a private repo, they're private, so the server needs auth to pull.

Generate a Personal Access Token (classic) with **only** `read:packages`:
- GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new.

On the server, as `deploy`:
```bash
echo "<PAT>" | docker login ghcr.io -u <GITHUB_USERNAME> --password-stdin     # "Login Succeeded"
```

### 5.4 Push and watch

```bash
git push origin main
```

The workflow runs three jobs:
1. `ci` — lint, type-check, build, test.
2. `build-and-push` — cross-build linux/arm64 via QEMU, push to GHCR. Takes 10–20 min the first time, faster on subsequent runs (GH Actions cache).
3. `deploy` — pauses for your approval; on approve, SSHes in, runs `scripts/deploy.sh`, swaps `:latest` to the new SHA-tagged images, recreates `api` + `web`, polls the health endpoint, rolls back to `:previous` on failure.

After the first round-trip is green, every push to `main` deploys automatically (with manual approval).

---

## Phase 6 — Operational verification

### 6.1 Cert renewal pipeline
Already proven during 4.5. Re-run after any nginx config change.

### 6.2 Port closure check (from your laptop)
Mongo and Redis must not be reachable from the public internet:
```bash
curl --connect-timeout 8 -v telnet://<VM_IP>:27017 2>&1 | tail -3   # "Connection timed out"
curl --connect-timeout 8 -v telnet://<VM_IP>:6379  2>&1 | tail -3   # "Connection timed out"
```

### 6.3 Swagger basic-auth
Open https://api.mizanalhofaz.com/api/v1/docs in a browser. Username `admin`, password `SWAGGER_BASIC_AUTH_PASSWORD`. Swagger UI must load.

### 6.4 Backups (24 h after first deploy)
```bash
ls -la /var/backups/mongo/        # expect dump-YYYYMMDD-HHMMSS.gz
```

### 6.5 Restore test
A backup that's never been restored isn't a backup. Restore against a scratch namespace (won't touch live data):
```bash
LATEST=$(ls -1t /var/backups/mongo/dump-*.gz | head -1)
docker run --rm -i --network repo_quraan-internal \
  -v /var/backups/mongo:/backups mongo:7.0 \
  mongorestore --uri="mongodb://$MONGO_ROOT_USERNAME:$MONGO_ROOT_PASSWORD@mongodb:27017/?authSource=admin" \
               --gzip --archive="/backups/$(basename "$LATEST")" \
               --nsFrom='quraan_quiz.*' --nsTo='restore_test.*'
# In a Mongo shell: confirm the restore_test DB exists, then drop it.
```

---

## Verification checklist

- [x] `https://mizanalhofaz.com` returns the web app on a valid Let's Encrypt cert.
- [x] `https://www.mizanalhofaz.com` → 301 to apex.
- [x] `https://api.mizanalhofaz.com/health` → 200 JSON, DB + Redis healthy.
- [x] `https://api.mizanalhofaz.com/api/v1/docs` → 401 without creds; loads with admin + `SWAGGER_BASIC_AUTH_PASSWORD`.
- [x] Admin login with `SEED_ADMIN_PHONE` / `SEED_ADMIN_PASSWORD` works.
- [x] `docker compose ps`: all long-running services `(healthy)`.
- [x] `27017` and `6379` unreachable from the laptop (Connection timed out).
- [x] `certbot renew --dry-run` succeeds for both domains.
- [x] CI/CD round-trip: a push to `main` triggers ci → build-and-push → deploy all green; site stays up.
- [ ] After 24 h: `/var/backups/mongo` has a dump; restore test succeeds.
