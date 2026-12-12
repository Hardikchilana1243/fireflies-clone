# Fireflies.ai Clone

> **Disclaimer:** This is an **unofficial** clone of the Fireflies.ai post-meeting workspace built for a full-stack software engineering hiring assignment. It is not affiliated with or endorsed by Fireflies.ai.

## Overview

A full-stack meeting notes, interactive transcription, and AI summary workspace inspired by Fireflies.ai, built incrementally with:

- **Frontend:** Next.js (App Router), TypeScript (strict), Tailwind CSS, ESLint (`frontend/`)
- **Backend:** Python, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy 2.x, Alembic, SQLite, Pytest (`backend/`) — REST APIs for meetings, transcript import/CRUD, deterministic meeting intelligence, and action item management are implemented; UI phases follow next

## Repository Structure

```text
fireflies-clone/
├── backend/              # FastAPI service, Alembic migrations, seeds, DB foundation & tests
│   ├── alembic/          # Alembic migration environment and versioned migrations
│   ├── app/
│   │   ├── api/v1/       # Versioned REST endpoints (health, imports, meetings, transcripts, intelligence, action items)
│   │   ├── core/         # Typed Pydantic settings, ASGI request-body limit middleware, and logging
│   │   ├── db/           # SQLAlchemy 2.x Base, UTCDateTime, SQLite engine & sessions
│   │   ├── intelligence/ # Deterministic extractive summary, task, topic & chapter engine
│   │   ├── models/       # Relational SQLAlchemy ORM models (7 core tables)
│   │   ├── parsers/      # Timestamp and TXT/VTT transcript parsing utilities
│   │   ├── schemas/      # Pydantic 2.x request and response validation schemas
│   │   ├── seeds/        # Idempotent offline seed fixtures, validator & CLI
│   │   ├── services/     # Business logic and transactional SQLAlchemy services
│   │   └── main.py       # FastAPI application factory (CORS, error handling, routing)
│   ├── tests/            # Pytest test suite
│   ├── .env.example      # Example backend environment variables
│   ├── alembic.ini       # Alembic configuration (URL loaded dynamically via env.py)
│   ├── pytest.ini        # Pytest configuration
│   └── requirements.txt  # Pinned Python dependencies
├── docs/                 # Requirements, architecture, status, and UI references
├── frontend/             # Next.js App Router TypeScript application
│   ├── .env.example      # Example frontend environment variables
│   └── src/              # Source code (@/* alias)
├── .gitignore            # Repository ignore rules
└── README.md             # Project overview and local setup
```

## Environment Setup

Copy the example environment files before customizing local settings (real `.env` files are gitignored):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### Backend Environment Variables (`backend/.env.example`)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `APP_NAME` | `"Fireflies Clone API"` | OpenAPI & application title |
| `APP_VERSION` | `0.1.0` | API semantic version |
| `APP_ENV` | `development` | Runtime environment label |
| `DEBUG` | `false` | FastAPI debug mode and SQL echo |
| `API_V1_PREFIX` | `/api/v1` | URL prefix for versioned endpoints |
| `DATABASE_URL` | `sqlite:///./data/fireflies.db` | SQLite URL (relative paths resolve against `backend/`) |
| `CORS_ORIGINS` | `["http://localhost:3000","http://127.0.0.1:3000"]` | Allowed frontend origins (wildcard `*` rejected) |
| `LOG_LEVEL` | `INFO` | Python logging verbosity |
| `MAX_REQUEST_BODY_BYTES` | `3145728` | Overall ASGI request-body cap (3 MB) before multipart/JSON buffering |

> **Persistent SQLite in Production:** Point `DATABASE_URL` to an absolute path on a mounted persistent volume (for example, `sqlite:////var/data/fireflies/fireflies.db`) so data survives container restarts or redeploys.

### Frontend Environment Variables (`frontend/.env.example`)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000/api/v1` | Base URL for backend API requests |

## Local Development

### Prerequisites

- Node.js (v22+) and `npm`
- Python 3.12+

### Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m alembic upgrade head
python -m app.seeds
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/v1/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### Useful Database & Migration Commands

Run all Alembic and seed commands from `backend/`:

```bash
cd backend
python -m alembic upgrade head   # Apply migrations (creates parent dir if needed)
python -m alembic current        # Show current database revision
python -m alembic history        # List migration history
python -m app.seeds              # Seed 8 realistic sample meetings (idempotent)
```

> **Production Initialization:** Mount a persistent volume, point `DATABASE_URL` to an absolute path on that volume (for example, `sqlite:////var/data/fireflies/fireflies.db`), run `python -m alembic upgrade head` (and optionally `python -m app.seeds` once for demo data) as a deployment step before starting Uvicorn. Migrations and seeds are never run per request, and `Base.metadata.create_all()` is never called at startup.

### Backend Tests

```bash
cd backend
.venv/bin/python -m pip check
.venv/bin/python -m pytest -q
```

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

- App URL: `http://127.0.0.1:3000`
- Checks: `npm run lint`, `npm run typecheck`, `npm run build`

## Documentation

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Frontend API Contract](docs/FRONTEND_API_CONTRACT.md)
- [Meeting Intelligence](docs/MEETING_INTELLIGENCE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Acceptance Matrix](docs/ACCEPTANCE_MATRIX.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [UI References](docs/UI_REFERENCE.md)
