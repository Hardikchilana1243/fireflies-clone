# Fireflies.ai Clone

> **Disclaimer:** This is an **unofficial** clone of the Fireflies.ai post-meeting workspace built for a full-stack software engineering hiring assignment. It is not affiliated with or endorsed by Fireflies.ai.

## Overview

A full-stack meeting notes, interactive transcription, and AI summary workspace inspired by Fireflies.ai, built incrementally with:

- **Frontend:** Next.js (App Router), TypeScript (strict), Tailwind CSS, ESLint (`frontend/`)
- **Backend:** Python, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy 2.x, SQLite, Pytest (`backend/`) — expanding with Alembic migrations and domain modules in upcoming phases

## Repository Structure

```text
fireflies-clone/
├── backend/              # FastAPI service, configuration, SQLite foundation & tests
│   ├── app/
│   │   ├── api/v1/       # Versioned REST endpoints and centralized v1 router
│   │   ├── core/         # Typed Pydantic settings and logging configuration
│   │   ├── db/           # SQLAlchemy 2.x Base, UTCDateTime, SQLite engine & sessions
│   │   ├── models/       # Relational SQLAlchemy ORM models (7 core tables)
│   │   └── main.py       # FastAPI application factory (CORS, error handling, routing)
│   ├── tests/            # Pytest test suite
│   ├── .env.example      # Example backend environment variables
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
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/v1/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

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
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [UI References](docs/UI_REFERENCE.md)
