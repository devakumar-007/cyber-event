# Backend API — FastAPI + SQLAlchemy + MySQL

Phase 4 backend for the **Cybercrime Awareness and Online Scam Prevention Platform**, connected to the existing MySQL database `cybercrime_db`.

## Tech Stack

- Python 3.10+
- FastAPI & Uvicorn
- SQLAlchemy 2.x ORM
- PyMySQL + cryptography (MySQL 8+ `caching_sha2_password` support)
- Pydantic v2
- python-dotenv

## Environment Setup

Copy `.env.example` to `.env` inside `backend/` and fill in your local MySQL credentials:

```powershell
Copy-Item .env.example .env
```

Required variables:

- `DB_HOST` (e.g., `localhost`)
- `DB_PORT` (e.g., `3306`)
- `DB_NAME` (`cybercrime_db`)
- `DB_USER` (your MySQL username)
- `DB_PASSWORD` (your MySQL password)
- `CORS_ORIGINS` (default: `http://localhost:5173,http://127.0.0.1:5173`)

> Never commit `.env` or hardcode credentials in Python source files.

## Install & Run

```powershell
cd "c:\Users\hp\Desktop\CODE HACK\backend"
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Available API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check API & live MySQL connection (`200` healthy / `503` degraded) |
| `GET` | `/api/awareness` | List awareness guides (optional `?category=`, `limit`, `offset`) |
| `GET` | `/api/awareness/{content_id}` | Fetch a single awareness guide by ID |
| `POST` | `/api/scam-reports` | Validate & save a new scam report linked to `users.id` |
| `GET` | `/api/scam-reports` | List scam reports (optional `?status=`, `?scam_type=`, `?user_id=`) |
| `GET` | `/api/quiz/questions` | List quiz questions (optional `?category=`) |
| `GET` | `/api/quiz/questions/{question_id}` | Fetch a single quiz question by ID |
| `POST` | `/api/url-analysis` | Validate & save a URL with `risk_level="unknown"` (Phase 6 adds real detection) |

Interactive Swagger UI documentation is available at: **http://localhost:8000/docs**
