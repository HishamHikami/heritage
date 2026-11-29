# Riyadh Heritage

A location-based mobile game set in Riyadh's old city: walk to real places, collect characters and items, and read a short true story about each spot.

| Folder | What it is |
|---|---|
| `app/` | Expo (React Native, TypeScript) app for Android and iOS. Built with EAS. |
| `server/` | FastAPI API with SQLite and Alembic migrations. |
| `deploy/` | Production setup for the droplet: a systemd service (gunicorn on a unix socket), `update.sh`, backups and an Nginx example. **See [deploy/DEPLOY.md](deploy/DEPLOY.md).** |
| `infra/` | Docker Compose for **local development only**. |
| `.github/workflows/` | CI only: server tests on Python 3.12 and an app typecheck. |

**Rule: all game logic runs on the server.** That covers spawns, distance checks, catching and rewards. The app sends what the player does and draws what the server returns.

## Status: Phase 1 (foundation)

- [x] Monorepo layout
- [x] FastAPI + SQLite (WAL mode), with Alembic migrations that run on every deploy. Geo queries use a lat/lng bounding box plus haversine (`server/app/core/geo.py`), so no spatial extension is needed
- [x] JWT auth: register or log in with email or phone (Saudi `05…` numbers are normalised to `+966…`) and a password; `GET /auth/me`
- [x] Droplet deploy in the same style as the other apps: systemd + gunicorn on a unix socket, `/etc/heritage/env`, `deploy/update.sh`, daily backups and a backup before each deploy
- [x] Expo app: login and signup, and a live map centred on the player with a warm desert map style
- [ ] **Droplet session:** first-time setup from `deploy/DEPLOY.md`, Nginx and certbot for the API domain
- [ ] **Hisham:** install the preview APK on a real phone and confirm the map and your location show up

## Deploying the API

See [deploy/DEPLOY.md](deploy/DEPLOY.md) for first-time setup. After that, every deploy is one command, run as root on the droplet:

```bash
/srv/heritage/deploy/update.sh
```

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
# API on your machine (either way)
cd infra && docker compose up --build
# or: cd server && python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt && .venv/bin/alembic upgrade head && .venv/bin/uvicorn app.main:app --reload --host 0.0.0.0
# App (Expo Go works for quick UI checks; set EXPO_PUBLIC_API_URL to your LAN IP)
cd app && cp .env.example .env && npx expo start
```

### Server tests
```bash
cd server && .venv/bin/pytest     # uses a throwaway SQLite file, no setup needed
```

## Secrets
None are in the repo. On the droplet they live in `/etc/heritage/env` (root, `chmod 600`), and mobile secrets are EAS environment variables. `.gitignore` blocks `.env*` files (except the `.env.example` files), signing keys and local `*.db` files.

## Next: Phase 2 (core game)
Spots (lat/lng), server-side spawns, a catch endpoint with a ~50 m server-side distance check and a speed lock above ~20 km/h, and the collection book.
