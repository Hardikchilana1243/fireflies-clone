# Deployment Architecture & Readiness Guide

This document describes the production deployment architecture, operational checklist, and verified Phase 23 cloud deployment for the **Fireflies.ai Clone**.

---

## 0. Live Hosted Deployment (Verified Phase 23)

- **Frontend (Vercel Hobby):** `https://fireflies-clone-rust.vercel.app/`
- **Backend (Render Free):** `https://fireflies-clone-qw7w.onrender.com`
- **API v1 & OpenAPI Docs:** `https://fireflies-clone-qw7w.onrender.com/api/v1` · `https://fireflies-clone-qw7w.onrender.com/docs`
- **GitHub Repository:** `https://github.com/Hardikchilana1243/fireflies-clone`

### Live Verification Summary
- Public endpoints return HTTP `200` on `/`, `/login`, `/signup`, `/meetings`, `/tasks`, `/settings`, and `GET /api/v1/health` (`{"status":"ok"}`).
- Internal development preview routes (`/dev/design-system`, `/dev/motion`, `/dev/components`) return HTTP `404` on Vercel production.
- Isolated Chromium verification (`1440×900` desktop + `390×844` mobile) confirmed Landing → Login/Signup → Demo Workspace flow, 8 seeded meetings & 42 seeded action items, sorting, topic filter, bidirectional playback & chapters sync, literal transcript `<mark>` search, global transcript search deep-linking (`?t=&q=`), TXT/Markdown exports, Dark/Light themes, mobile responsiveness without horizontal overflow, temporary CRUD (manual create, `.txt` upload, paste import, summary edit, metadata edit, task create/edit/complete, UI delete) + reload persistence, zero console/page/CORS/localhost errors, and clean restoration of the 8 seeded meetings and 42 tasks.

### Ephemeral SQLite Limitation on Render Free
- Because Render Free does not include a mounted persistent disk, the live backend runs against **ephemeral container SQLite storage**.
- Data persists normally across API requests and browser refreshes while the service is running, and startup commands (`python -m alembic upgrade head && python -m app.seeds`) automatically initialize the 8 seeded meetings after a restart or redeploy.
- **Limitation:** Newly created, edited, or deleted records are **not guaranteed to survive Render Free service restarts, idle spin-downs, or redeployments**. Cold starts after idle spin-down can also take ~30–60 seconds on the initial request. For durable cross-restart persistence, upgrade to a single-instance deployment with a persistent disk mount as documented below.

---

## 1. Deployment Topology

Because SQLite uses a local file lock per host, deploy the application as a **single-instance backend** paired with a **mounted persistent volume** (do not scale SQLite across multiple instances with ephemeral or independent filesystems):

```text
+----------------------------------+       HTTPS / JSON       +--------------------------------------+
|   Next.js Frontend (Web App)     | -----------------------> |   Reverse Proxy / Platform Ingress   |
| NEXT_PUBLIC_API_BASE_URL=...     |                          | (Enforces >= 3 MB body limit + TLS)  |
+----------------------------------+                          +--------------------------------------+
                                                                                 |
                                                                                 v
                                                              +--------------------------------------+
                                                              |  FastAPI + Uvicorn (Single Worker)   |
                                                              |  0.0.0.0:$PORT  |  DEBUG=false       |
                                                              +--------------------------------------+
                                                                                 |
                                                                                 v
                                                              +--------------------------------------+
                                                              |  Mounted Persistent Volume           |
                                                              |  e.g. /var/data/fireflies/fireflies.db
                                                              +--------------------------------------+
```

---

## 2. Backend Production Environment Checklist

| Variable | Recommended Production Value | Notes |
| --- | --- | --- |
| `APP_ENV` | `production` | Identifies runtime environment. |
| `DEBUG` | `false` | Disables SQL echo and FastAPI debug traces. |
| `LOG_LEVEL` | `INFO` (or `WARNING`) | Controls structured logging verbosity. |
| `API_V1_PREFIX` | `/api/v1` | Matches frontend `NEXT_PUBLIC_API_BASE_URL`. |
| `DATABASE_URL` | `sqlite:////var/data/fireflies/fireflies.db` | Must point to an absolute path on persistent storage. |
| `CORS_ORIGINS` | `["https://your-frontend.example.com"]` | Exact HTTPS frontend origins only; `*` is rejected at startup. |
| `MAX_REQUEST_BODY_BYTES` | `3145728` (3 MB) | Guards ASGI before multipart/JSON buffering; keep proxy limit `>= 3 MB`. |

---

## 3. Startup, Migration & Seeding Workflow

Run migrations **before** starting the web process (never run Alembic per request, and `Base.metadata.create_all()` is never called on startup):

```bash
cd backend
python -m alembic upgrade head
python -m app.seeds
uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
```

### Operational Guarantees Verified in Code
- **Automatic parent directory creation:** `create_db_engine()` creates the SQLite parent directory if missing.
- **SQLite connection hardening:** Every DBAPI connection sets `PRAGMA foreign_keys = ON;` and `PRAGMA busy_timeout = 30000;`.
- **Idempotent seeding:** `python -m app.seeds` records completion in `seed_history`, so re-running during restarts preserves user edits, manually created meetings, and deleted seeded meetings.
- **Health probe:** Configure the platform health check against `GET /api/v1/health` (`200 OK`, `{"status": "ok"}`).

---

## 4. Reverse-Proxy & Hosting Body Limits

- The FastAPI application embeds `RequestBodyLimitMiddleware` enforcing `MAX_REQUEST_BODY_BYTES` (default `3 MB`) across both `Content-Length` headers and chunked/streamed ASGI bodies, while `POST /api/v1/meetings/import/file` enforces a `2 MB` per-file UTF-8 limit.
- Ensure any upstream reverse proxy (Nginx `client_max_body_size`, Render/Railway/Fly ingress limits, Cloudflare) permits at least `3 MB` so valid `<= 2 MB` multipart transcript uploads are not prematurely dropped upstream, while still rejecting abusive oversized bodies at the edge.

---

## 5. Frontend Configuration

- **Frontend build & start commands:**
  ```bash
  cd frontend
  npm ci
  NEXT_PUBLIC_API_BASE_URL=https://<your-backend-host>/api/v1 npm run build
  npm run start -- --port "${PORT:-3000}"
  ```
- Set `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-host>/api/v1` during frontend build/runtime so production builds never depend on `localhost:8000`.
- Add the exact deployed frontend origin (`https://<your-frontend-host>`) to backend `CORS_ORIGINS`.
- Internal `/dev/design-system`, `/dev/motion`, and `/dev/components` preview routes call `notFound()` when `NODE_ENV=production` (verified HTTP `404` under `next start`).

---

## 6. Security & Known Limitations Disclosure

- Per the assignment contract, authentication, multi-user isolation, and confidential tenant encryption are outside scope (`default logged-in user` assumption). `/login` and `/signup` provide mocked demo onboarding (`Alex Morgan`) with disabled OAuth buttons and zero password/credential collection.
- CORS protects browser cross-origin reads but is **not authentication**; the hosted deployment operates as a public shared demonstration environment (`SharedDemoImportNotice` warns against uploading confidential transcripts).
- Seeded calls without audio (`media_url=null`) run simulated `requestAnimationFrame` playback; meeting summaries, topics, and chapters use local deterministic heuristics; PDF export and external live integrations are deferred/placeholders.
