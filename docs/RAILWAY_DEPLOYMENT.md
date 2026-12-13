# SkillNest — Railway Free Plan Deployment Guide (FS-031)

This guide explains how to deploy **SkillNest** live for **₹0** using the **Railway Free Plan** while preserving the Next.js, React, Node.js, and local SQLite persistence stack.

---

## 1. Free-Tier Architecture & Resource Limits

SkillNest is tuned specifically to operate cleanly within Railway's Free Plan limits:

| Resource | Railway Free Plan Limit | SkillNest Optimization |
| --- | --- | --- |
| **Memory (RAM)** | 512 MB per service | Single-process launcher (`scripts/start-server.mjs`) with `--max-old-space-size=384`, zero external UI frameworks, and `images.unoptimized: true`. |
| **CPU** | 1 vCPU per service | Lightweight parameterized `node:sqlite` queries with 10 indexes and WAL mode. |
| **Persistent Disk** | 500 MB volume | Single local SQLite database at `/data/skillnest.sqlite` + clean WAL checkpoints on `SIGTERM`. |
| **Monthly Allowance** | $5 free monthly usage | `sleepApplication: true` in `railway.json` allows automatic sleeping during idle periods; zero polling or keep-alive requests. |
| **External Services** | ₹0 / No credit card | No external Postgres, MongoDB, Redis, auth SaaS, or paid APIs. |

---

## 2. Included Railway Deployment Files

- [`railway.json`](../railway.json): Configures Railpack build (`npm run build`), start command (`npm run start`), `/api/health` healthcheck, `sleepApplication: true`, and restart policy (`ON_FAILURE`).
- [`.node-version`](../.node-version): Pins Node.js `22` (includes built-in `node:sqlite`).
- [`scripts/start-server.mjs`](../scripts/start-server.mjs): Initializes SQLite safely at runtime, binds Next.js to `0.0.0.0` and Railway's assigned `PORT`, and checkpoints SQLite WAL cleanly on `SIGTERM`.
- [`src/app/api/health/route.js`](../src/app/api/health/route.js): Verifies SQLite readiness (`SELECT 1`) for Railway healthchecks.
- [`src/lib/db.js`](../src/lib/db.js): Uses `DATABASE_PATH` (or `RAILWAY_VOLUME_MOUNT_PATH/skillnest.sqlite`), initializes schema automatically, and seeds synthetic demonstration data **only when `users` has 0 rows** so restarts and redeployments never overwrite existing lessons or learner completions.

---

## 3. Step-by-Step Manual Deployment (Railway Dashboard)

1. **Create Free Account & Project:**
   - Sign in to [Railway](https://railway.app/) with GitHub (Free Plan — do not select or upgrade to a paid Hobby/Pro plan).
   - Click **New Project** → **Deploy from GitHub repo**.
   - Select **`Mayur142-CODE/skillnest`** (`main` branch).

2. **Attach a Free Persistent Volume (`/data`):**
   - Open your deployed service in Railway → **Volumes** (or **Settings → Volumes** / right-click canvas → **Volume**).
   - Click **Add Volume**.
   - Set **Mount Path** to:
     ```text
     /data
     ```
   - Save and deploy. *(Within free-tier 500 MB volume allowance.)*

3. **Configure Environment Variables (Service → Variables):**
   Add the following variables:
   ```text
   DATABASE_PATH=/data/skillnest.sqlite
   SESSION_COOKIE_NAME=skillnest_session
   SESSION_TTL_HOURS=24
   NODE_ENV=production
   ```
   *(Do **not** hardcode `localhost` or `PORT`; Railway injects `PORT` and `RAILWAY_PUBLIC_DOMAIN` automatically, and SkillNest reads `x-forwarded-proto` / `x-forwarded-host` for secure HTTPS cookies and CSRF Origin checks.)*

4. **Verify Build & Start Settings (Auto-loaded from `railway.json`):**
   - **Build Command:** `npm run build`
   - **Start Command:** `npm run start`
   - **Healthcheck Path:** `/api/health`
   - **App Sleeping:** Enabled (`sleepApplication: true`)

5. **Generate a Free Public Domain:**
   - Open **Settings → Networking → Public Networking**.
   - Click **Generate Domain** to receive your free `https://<your-service>.up.railway.app` URL.

6. **Verify Live Deployment:**
   - Open `https://<your-service>.up.railway.app/api/health` → confirms `{"status":"ok","database":"ready"}`.
   - Open `https://<your-service>.up.railway.app/login` → sign in with `admin@skillnest.example.test` / `AdminDemo!2026` or `maya.lin@skillnest.example.test` / `LearnerDemo!2026`.
   - Create/publish a lesson or complete a lesson, redeploy or restart the service, and confirm records persist on `/data/skillnest.sqlite`.

7. **Monitor Free-Tier Resource Usage:**
   - Open **Observability / Metrics** on the service to verify RAM stays well under `512 MB` and disk usage under `500 MB`.
   - Check **Workspace → Usage** regularly to confirm usage remains within the $5 free monthly allowance.
