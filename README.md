# Cybercrime Awareness and Online Scam Prevention Platform

A full-stack cybersecurity platform built with **React + Vite + Tailwind CSS**, **Python + FastAPI + SQLAlchemy**, and **MySQL (`cybercrime_db`)**.

> **Status:** All Phases **1–10** implemented, audited, and verified.

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router DOM, Axios, Lucide React
- **Backend:** Python 3.10+, FastAPI, Uvicorn, SQLAlchemy 2.x, PyMySQL, cryptography, Pydantic v2, bcrypt, PyJWT, python-dotenv
- **Database:** MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`)
- **API Docs / Testing:** Swagger UI (`/docs`), Postman

## Project Structure

```text
CODE HACK/
├── database/
│   ├── schema.sql                # 6 MySQL tables, FKs, CHECKs, indexes
│   ├── seed.sql                  # 8 awareness guides & 20 quiz questions (safe data only)
│   └── README.md                 # MySQL Workbench setup & verification guide
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS, global error handler, routers
│   │   ├── core/
│   │   │   ├── config.py         # Env-driven app, MySQL & JWT settings
│   │   │   ├── database.py       # SQLAlchemy engine, SessionLocal, get_db()
│   │   │   └── security.py       # bcrypt hashing, JWT auth, RBAC dependencies
│   │   ├── models/               # 6 SQLAlchemy ORM models matching schema.sql
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── routers/              # auth, users, health, awareness, quiz, url_analysis, scam_reports, admin_*
│   │   └── services/
│   │       └── url_analyzer.py   # Zero-network heuristic URL risk scorer
│   ├── .env.example
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/           # Navbar, Footer, Sidebar, Card, Button, FormField, Modal, StatCard, AnalyticsCharts, ProtectedRoute, StatusPanel, Hero, FeatureCard
│   │   ├── context/AuthContext.jsx
│   │   ├── data/mockData.js      # Shared categories & homepage highlights
│   │   ├── pages/                # Home, Login, Signup, Dashboard, Profile, Awareness, AwarenessDetail, LinkChecker, ReportScam, Quiz, AdminDashboard
│   │   ├── services/api.js       # Axios client with JWT & 401 auto-logout interceptors
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Setup & Run Instructions

### 1. Database Setup (MySQL)

1. Open **MySQL Workbench** and connect to your local MySQL server.
2. Execute [database/schema.sql](database/schema.sql) to create `cybercrime_db` and all 6 tables.
3. Execute [database/seed.sql](database/seed.sql) to load the 8 awareness guides and 20 educational quiz questions.

*(No default admin account or plain-text password is seeded. Sign up through the UI/API, then promote a test account in MySQL if needed: `UPDATE users SET role = 'admin' WHERE email = 'you@example.com';`)*

### 2. Backend Setup (FastAPI)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
py -c "import secrets; print(secrets.token_urlsafe(48))"
```

Open `backend/.env` and set:
- `DB_HOST=localhost`
- `DB_PORT=3306`
- `DB_NAME=cybercrime_db`
- `DB_USER=<your_mysql_user>`
- `DB_PASSWORD=<your_mysql_password>`
- `JWT_SECRET_KEY=<generated_random_secret>`
- `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`

Run the API server:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **Swagger UI:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/health

### 3. Frontend Setup (React + Vite)

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

- **Web App:** http://localhost:5173

## Key API Endpoints

| Area | Endpoints | Access |
| --- | --- | --- |
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / JWT |
| Profile | `GET /api/users/profile`, `PUT /api/users/profile` (`full_name` only) | JWT |
| Awareness | `GET /api/awareness`, `GET /api/awareness/{id}` | Public |
| Admin Awareness | `POST /api/admin/awareness`, `PUT/DELETE /api/admin/awareness/{id}` | Admin |
| URL Analysis | `POST /api/url-analysis`, `GET /api/url-analysis/history` | JWT |
| Scam Reports | `POST /api/scam-reports`, `GET /api/scam-reports/my-reports`, `GET /api/scam-reports/my-reports/{id}` | JWT |
| Admin Reports | `GET /api/admin/scam-reports`, `GET /api/admin/scam-reports/{id}`, `PATCH /api/admin/scam-reports/{id}/status` | Admin |
| Quiz | `GET /api/quiz/questions`, `GET /api/quiz/questions/{id}` *(answers hidden)* | Public |
| Quiz Submit/History | `POST /api/quiz/submit`, `GET /api/quiz/my-attempts` | JWT |
| Admin Quiz CRUD | `GET/POST /api/admin/quiz/questions`, `PUT/DELETE /api/admin/quiz/questions/{id}` | Admin |
| Admin Users | `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/role` | Admin |
| Admin Analytics | `GET /api/admin/analytics/overview`, `/scam-reports`, `/url-analysis`, `/quiz-performance` | Admin |

## Security Highlights

- Passwords hashed with **bcrypt** (never stored or returned in plaintext).
- Stateless **JWT** authentication with configurable expiration and live DB role checks on every protected request.
- Strict **Role-Based Access Control** (`user` / `admin`) enforced on backend; self-demotion protection prevents admins from removing their own admin access.
- Anti-enumeration login error (`"Invalid email or password."`).
- Zero-network heuristic URL analyzer — never opens, fetches, or renders submitted URLs as clickable links.
- Global exception handler prevents stack trace or credential leakage.
- Parameterized SQLAlchemy ORM queries throughout (zero raw string SQL).
- `.env` excluded from Git via `.gitignore`; `.env.example` templates provided for both frontend and backend.

## Deployment Checklist

1. Set a strong unique `JWT_SECRET_KEY` and production `CORS_ORIGINS` (HTTPS domain only) in backend environment variables.
2. Run `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2` behind a TLS reverse proxy (Nginx / Caddy / managed PaaS).
3. Run `npm run build` in `frontend/` and serve `frontend/dist/` with SPA fallback (`try_files $uri /index.html;`) over HTTPS.
4. Configure automated MySQL backups and restrict database network access to the backend host only.
