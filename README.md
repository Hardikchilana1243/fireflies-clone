# Fireflies.ai Clone

> **Disclaimer:** This is an **unofficial** clone of the Fireflies.ai post-meeting workspace built for a full-stack software engineering hiring assignment. It is not affiliated with or endorsed by Fireflies.ai.

## Overview

A full-stack meeting notes, interactive transcription, and AI summary workspace inspired by Fireflies.ai, built incrementally with:

- **Frontend:** Next.js (App Router), TypeScript (strict), Tailwind CSS, ESLint (`frontend/`)
- **Backend:** Python, FastAPI, Uvicorn (`backend/`) — expanding to SQLAlchemy 2.x, Pydantic, SQLite, Alembic, and Pytest in upcoming phases

## Repository Structure

```text
fireflies-clone/
├── backend/              # FastAPI service and Python virtual environment
│   ├── app/              # Application package (API routers & entrypoint)
│   └── requirements.txt  # Pinned Python dependencies
├── docs/                 # Requirements, architecture, status, and UI references
├── frontend/             # Next.js App Router TypeScript application
│   └── src/              # Source code (@/* alias)
├── .gitignore            # Repository ignore rules
└── README.md             # Project overview and local setup
```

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

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

- App URL: `http://127.0.0.1:3000`

## Documentation

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [UI References](docs/UI_REFERENCE.md)
