# Riyadh Heritage

A location-based mobile game set in Riyadh's old city: walk to real places, collect characters and items, and read a short true story about each spot.

| Folder | What it is |
|---|---|
| `app/` | Expo (React Native, TypeScript) app for Android and iOS. Built with EAS. |
| `server/` | FastAPI API, with PostgreSQL + PostGIS and Alembic migrations. |
| `infra/` | Docker Compose stack, Nginx site config and the deploy script for the droplet. |
| `.github/workflows/` | CI (server tests and app typecheck) and auto-deploy on push to `main`. |

**Rule: all game logic runs on the server.** That covers spawns, distance checks, catching and rewards. The app sends what the player does and draws what the server returns.

## Status: Phase 1 (foundation)

- [x] Monorepo layout
- [x] FastAPI + PostGIS, with Alembic migrations that run on every deploy
- [x] JWT auth: register or log in with email or phone (Saudi `05…` numbers are normalised to `+966…`) and a password; `GET /auth/me`
- [x] Docker Compose stack (api + postgis). The API listens on `127.0.0.1` only, behind the host's Nginx with HTTPS
- [x] GitHub Action: run tests, then SSH into the droplet and run `infra/deploy.sh`
- [x] Expo app: login and signup, and a live map centred on the player with a warm desert map style
- [ ] **Hisham:** set up the droplet, secrets and domain (below)
- [ ] **Hisham:** install the preview APK on a real phone and confirm the map and your location show up

---

## 1. Droplet setup (one time)

```bash
# On the droplet (Docker + Compose plugin, Nginx and certbot already installed)
git clone git@github.com:HishamHikami/heritage.git /opt/heritage   # or any path; this is DEPLOY_PATH
cd /opt/heritage/infra
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD (openssl rand -hex 24) and JWT_SECRET (openssl rand -hex 32)
./deploy.sh                      # builds, migrates, health-checks
curl http://127.0.0.1:8000/health   # -> {"status":"ok","postgis":"3.5..."}
```

Then set up Nginx and HTTPS for the API subdomain (for example `api.yourdomain.com`). Point an A record at the droplet first. The steps are at the top of [`infra/nginx/heritage-api.conf`](infra/nginx/heritage-api.conf). The config proxies to the API, rate-limits `/auth/`, and serves `/assets/` from `/var/www/heritage-assets` for game art later.

If port 8000 is already used on the droplet, set `API_PORT` in `infra/.env` and change the port in the Nginx config to match.

## 2. Auto-deploy (GitHub Action)

The workflow is [`.github/workflows/ci-deploy.yml`](.github/workflows/ci-deploy.yml). Every push runs the tests. A push to `main` also deploys when the tests pass.

1. Create a deploy key pair: `ssh-keygen -t ed25519 -f heritage_deploy -N ""`. Add `heritage_deploy.pub` to `~/.ssh/authorized_keys` for the deploy user on the droplet. That user needs to be able to run `docker` and must have read access to the repo (a GitHub deploy key on the droplet, or HTTPS with a token).
2. In GitHub, go to **Settings → Environments** and create an environment named `production`. Add these secrets to it:

| Secret | Value |
|---|---|
| `DROPLET_HOST` | the droplet IP or hostname |
| `DROPLET_USER` | the deploy user |
| `DROPLET_SSH_KEY` | the contents of the private key `heritage_deploy` |
| `DEPLOY_PATH` | for example `/opt/heritage` |
| `DROPLET_PORT` | optional, defaults to 22 |

The deploy runs `git pull` (fast-forward only), then `docker compose up -d --build`. The api container runs `alembic upgrade head` and then starts uvicorn. If `/health` doesn't pass, the job fails and prints the logs.

## 3. Mobile app

### Google Maps key
In Google Cloud, enable **Maps SDK for Android** and **Maps SDK for iOS**. Restrict the key to the Android package and SHA-1, and to the iOS bundle ID. The bundle ID defaults to `com.riyadhheritage.app`; you can override it with the `APP_BUNDLE_ID` env var before the first store build.

### EAS (Expo account)
```bash
cd app
npm install
npx eas-cli@latest login
npx eas-cli@latest init                # links the project and writes the projectId
npx eas-cli@latest env:set --name GOOGLE_MAPS_API_KEY  --value <key> --environment preview --environment production --visibility sensitive
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL  --value https://api.yourdomain.com --environment preview --environment production --visibility plaintext
```

### Build and install on a phone
```bash
npm run build:apk     # EAS "preview" profile -> installable .apk link / QR code
npm run build:ios     # internal iOS build (needs Apple developer account; register test devices)
```
Store builds use `npx eas-cli@latest build --profile production` (AAB and IPA), then `eas submit`.

**Phase 1 acceptance test on the phone:** open the app, create an account, allow location, and check that the desert-styled map shows your blue dot. The top card should show your coordinates and accuracy. Pan away, then tap **Centre on me**.

### Local development
```bash
# API + DB on your machine
cd infra && docker compose -f docker-compose.yml -f docker-compose.dev.yml --env-file .env.example up -d
# App (Expo Go works for quick UI checks; set EXPO_PUBLIC_API_URL to your LAN IP)
cd app && cp .env.example .env && npx expo start
```

### Server tests
```bash
cd server && python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
createdb heritage_test   # in the PostGIS container: docker exec heritage-db-1 createdb -U heritage heritage_test
TEST_DATABASE_URL=postgresql+psycopg://heritage:<password>@localhost:5432/heritage_test .venv/bin/pytest
```

## Secrets
None are in the repo. On the droplet they live in `infra/.env`. Mobile secrets are EAS environment variables, and deploy secrets are GitHub environment secrets. `.gitignore` blocks `.env*` files (except the `.env.example` files) and signing keys.

## Next: Phase 2 (core game)
Spots (PostGIS points), server-side spawns, a catch endpoint with a ~50 m server-side distance check and a speed lock above ~20 km/h, and the collection book.
