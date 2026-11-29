# Riyadh Heritage

A location-based mobile game set in Riyadh's old city: walk to real places, collect characters and items, and read a short true story about each spot.

| Folder | What it is |
|---|---|
| `app/` | Expo (React Native, TypeScript) app for Android and iOS. The APK is built on GitHub Actions. |
| `server/` | FastAPI API with SQLite and Alembic migrations. |
| `deploy/` | Production setup for the droplet: a systemd service (gunicorn on a unix socket), `update.sh`, backups and an Nginx example. **See [deploy/DEPLOY.md](deploy/DEPLOY.md).** |
| `infra/` | Docker Compose for **local development only**. |
| `.github/workflows/` | `ci.yml`: server tests (Python 3.12) + app typecheck, on pushes to `main` and on PRs. `android-apk.yml`: manual APK build. |

**Rule: all game logic runs on the server.** That covers spawns, distance checks, catching and rewards. The app sends what the player does and draws what the server returns.

## Status: Phase 1 (foundation)

- [x] Monorepo layout
- [x] FastAPI + SQLite (WAL mode), with Alembic migrations that run on every deploy. Geo queries use a lat/lng bounding box plus haversine (`server/app/core/geo.py`), so no spatial extension is needed
- [x] JWT auth: register or log in with email or phone (Saudi `05…` numbers are normalised to `+966…`) and a password; `GET /auth/me`
- [x] Droplet deploy in the same style as the other apps: systemd + gunicorn on a unix socket, `/etc/heritage/env`, `deploy/update.sh`, daily backups and a backup before each deploy
- [x] Expo app: login and signup, and a live map centred on the player with a warm desert map style
- [x] Deployed on the droplet at `https://heritage-api.halacreative.com`, from `main`
- [x] Manual GitHub Actions workflow to build the Android APK (not run yet)
- [ ] **Hisham:** fix GitHub billing, add the build secrets, approve the first APK build, then test it on a real phone

## Deploying the API

See [deploy/DEPLOY.md](deploy/DEPLOY.md) for first-time setup. After that, every deploy is one command, run as root on the droplet:

```bash
/srv/heritage/deploy/update.sh
```

## 3. Mobile app

The Android APK is built on **GitHub Actions** with Gradle. No Expo account or EAS is used. The workflow is [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml). It is **manual only**: it never runs on push. To start it, go to **Actions → Android APK → Run workflow**. When it finishes, the APK is under the run's **Artifacts**.

### One-time setup (repository secrets)
Add these under **Settings → Secrets and variables → Actions**:

| Secret | What it is |
|---|---|
| `GOOGLE_MAPS_API_KEY` | Google Cloud key with **Maps SDK for Android** enabled. Restrict it to package `com.riyadhheritage.app` + the signing SHA-1 (the build log prints it). |
| `ANDROID_KEYSTORE_BASE64` | Release signing key, base64-encoded (`base64 -w0 release.jks`). |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password. |
| `ANDROID_KEY_ALIAS` | Key alias inside the keystore. |
| `ANDROID_KEY_PASSWORD` | Key password (same as the keystore password for `.p12` files). |

Create the signing key once, and **keep a backup**. Every future update must be signed with it, and it becomes the Play Store upload key:
```bash
keytool -genkeypair -v -keystore release.jks -alias heritage -keyalg RSA -keysize 4096 -validity 10000
```
Without the keystore secrets, the workflow still produces an APK signed with a throwaway debug key. That's fine for a first test, but testers must uninstall it before installing a release-signed one.

Each run sets `versionCode` to the run number, so a newer APK installs over an older one. The API URL defaults to `https://heritage-api.halacreative.com` and can be changed when starting a run.

iOS builds (TestFlight) will be added later. They need a macOS runner and Apple signing.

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
None are in the repo. On the droplet they live in `/etc/heritage/env` (root, `chmod 600`), and app build secrets are GitHub Actions repository secrets. `.gitignore` blocks `.env*` files (except the `.env.example` files), signing keys and local `*.db` files.

## Next: Phase 2 (core game)
Spots (lat/lng), server-side spawns, a catch endpoint with a ~50 m server-side distance check and a speed lock above ~20 km/h, and the collection book.
