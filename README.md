# Riyadh Heritage

A location-based mobile game set in Riyadh's old city: walk to real places, collect characters and items, and read a short true story about each spot.

| Folder | What it is |
|---|---|
| `app/` | Expo (React Native, TypeScript) app for Android and iOS. Both are built on GitHub Actions. |
| `server/` | FastAPI API with SQLite and Alembic migrations. |
| `deploy/` | Production setup for the droplet: a systemd service (gunicorn on a unix socket), `update.sh`, backups and an Nginx example. **See [deploy/DEPLOY.md](deploy/DEPLOY.md).** |
| `infra/` | Docker Compose for **local development only**. |
| `.github/workflows/` | `ci.yml`: server tests (Python 3.12) + app typecheck, on pushes to `main` and on PRs. `android-apk.yml` / `ios-testflight.yml`: manual app builds. |

**Rule: all game logic runs on the server.** That covers spawns, distance checks, catching and rewards. The app sends what the player does and draws what the server returns.

## Status: Phase 1 (foundation)

- [x] Monorepo layout
- [x] FastAPI + SQLite (WAL mode), with Alembic migrations that run on every deploy. Geo queries use a lat/lng bounding box plus haversine (`server/app/core/geo.py`), so no spatial extension is needed
- [x] JWT auth: register or log in with email or phone (Saudi `05…` numbers are normalised to `+966…`) and a password; `GET /auth/me`
- [x] Droplet deploy in the same style as the other apps: systemd + gunicorn on a unix socket, `/etc/heritage/env`, `deploy/update.sh`, daily backups and a backup before each deploy
- [x] Expo app: login and signup, and a live map centred on the player with a warm desert map style
- [x] Deployed on the droplet at `https://heritage-api.halacreative.com`, from `main`
- [x] Manual GitHub Actions workflows for the Android APK and the iPhone TestFlight build (not run yet)
- [ ] **Hisham:** fix GitHub billing, add the build secrets, approve the first builds, then test on real phones

## Deploying the API

See [deploy/DEPLOY.md](deploy/DEPLOY.md) for first-time setup. After that, every deploy is one command, run as root on the droplet:

```bash
/srv/heritage/deploy/update.sh
```

## Mobile app (Android + iPhone)

Both apps are built on **GitHub Actions**. No Expo account or EAS is used. Both workflows are **manual only**: they never run on push. To start one, go to **Actions → (workflow) → Run workflow**.

| Workflow | Runner | Output |
|---|---|---|
| [`android-apk.yml`](.github/workflows/android-apk.yml) | Linux | A signed `.apk` under the run's **Artifacts**. Install it directly on Android phones. |
| [`ios-testflight.yml`](.github/workflows/ios-testflight.yml) | macOS (billed at a higher rate) | A signed `.ipa`, uploaded to **TestFlight** and also kept under Artifacts. |

Each run uses its run number as the build number, so newer builds install as updates. The API URL defaults to `https://heritage-api.halacreative.com`.

All secrets below go in **Settings → Secrets and variables → Actions → Repository secrets**. Never commit them or paste them in chat.

### Google Maps keys (one per platform)
In one Google Cloud project (with billing enabled; map loads in mobile apps are free), enable **Maps SDK for Android** and **Maps SDK for iOS**, then create **two** API keys:

| Secret | Restrictions in Google Cloud |
|---|---|
| `GOOGLE_MAPS_ANDROID_API_KEY` | Application: **Android apps**, package `com.halacreative.heritage` + the release key's SHA-1. API: **Maps SDK for Android** only. |
| `GOOGLE_MAPS_IOS_API_KEY` | Application: **iOS apps**, bundle ID `com.halacreative.heritage`. API: **Maps SDK for iOS** only. |

There are two keys because a key can be restricted to Android apps *or* iOS apps, not both. Each key is built into its app, so it must be locked to that app.

### Android signing
| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | key alias (for example `heritage`) |
| `ANDROID_KEY_PASSWORD` | key password |

Create it once and **keep a backup**. Every future update must be signed with it, and it becomes the Play Store upload key:
```bash
keytool -genkeypair -v -keystore release.jks -alias heritage -keyalg RSA -keysize 4096 -validity 10000
keytool -list -v -keystore release.jks -alias heritage | grep SHA1   # for the Maps key restriction
```
Without these secrets, the workflow still builds an APK signed with a throwaway debug key. That's fine for one test, but testers must uninstall it before installing a release-signed one.

### iPhone signing (Apple Developer account)
1. **App ID:** at developer.apple.com → Certificates, IDs & Profiles → Identifiers, register the bundle ID `com.halacreative.heritage`.
2. **App record:** in App Store Connect → Apps → **+**, create the app with that bundle ID. TestFlight uploads need it.
3. **API key:** in App Store Connect → Users and Access → Integrations → App Store Connect API, create a key with the **App Manager** role. Download the `.p8` file (you can only download it once).
4. **Distribution certificate:** no Mac is needed. Run this on any Linux machine (for example the droplet):
   ```bash
   openssl req -new -newkey rsa:2048 -nodes -keyout dist.key -out dist.csr -subj "/CN=Riyadh Heritage Distribution"
   # Upload dist.csr at developer.apple.com → Certificates → + → "Apple Distribution", download distribution.cer
   openssl x509 -inform DER -in distribution.cer -out dist.pem
   openssl pkcs12 -export -legacy -inkey dist.key -in dist.pem -out dist.p12   # choose a password
   ```
   Keep `dist.key` and `dist.p12` backed up and private.

| Secret | Value |
|---|---|
| `APPLE_TEAM_ID` | 10-character Team ID (developer.apple.com → Membership) |
| `APPLE_API_KEY_ID` | Key ID of the App Store Connect API key |
| `APPLE_API_ISSUER_ID` | Issuer ID shown on the same page |
| `APPLE_API_KEY_P8` | Contents of `AuthKey_XXXX.p8`, pasted as-is from Notepad (base64 also accepted) |
| `IOS_DIST_CERT_P12_BASE64` | `base64 -w0 dist.p12` |
| `IOS_DIST_CERT_PASSWORD` | the `.p12` password |

The provisioning profile is created and downloaded automatically by fastlane ([`app/fastlane/Fastfile`](app/fastlane/Fastfile)), using the API key. After an upload, Apple processes the build for about 10–30 minutes. Then add testers in App Store Connect → TestFlight.

### Renewals and where the signing keys live
| What | Expires | Where |
|---|---|---|
| Android release key (`heritage`, SHA-1 `3A:E5:E8:87:…:87:67`) | Apr 2054 | `/root/heritage-signing/` on the droplet + Hisham's password manager. **Never regenerate it**: installed apps could no longer be updated. |
| Apple Distribution certificate (SHA-1 `41:4D:B6:21:…:B9:02`) | **30 Nov 2027** | `/root/heritage-signing/ios/` on the droplet. Before it expires, make a new CSR, create a new certificate, and update `IOS_DIST_CERT_P12_BASE64` / `IOS_DIST_CERT_PASSWORD`. Apps already on the App Store aren't affected when it expires. |
| App Store Connect API key (`Heritage CI`) | Doesn't expire | `.p8` file in Hisham's password manager; revoke it in App Store Connect if leaked. |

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
