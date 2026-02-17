# AI-Powered Diet Consultant Management System

A full-stack intelligent diet management platform integrating **AI-based diet plan generation**, **nutritionist feedback**, **progress tracking**, and **n8n workflow automation**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3.13, FastAPI, SQLAlchemy, Pydantic |
| **Frontend** | React 19, Vite, Tailwind CSS 4, Recharts |
| **Database** | SQLite (SQLAlchemy — swappable to PostgreSQL) |
| **AI** | OpenAI GPT-4o-mini (with deterministic fallback plans) |
| **Auth** | JWT + bcrypt password hashing, RBAC |
| **Automation** | n8n webhooks for nutritionist workflow |

---
#

## Features

### For Users
- **Profile & Goal Setup** — age, gender, height, weight, activity level, diet type (standard/vegetarian/vegan/halal/keto/mediterranean), allergies, health goal
- **Nutrition Engine** — automatic BMR (Mifflin-St Jeor), TDEE, daily calorie & macro computation
- **AI Diet Plans** — generate 7-day personalized meal plans with per-meal calorie/macro breakdown
- **Progress Tracking** — daily weight & adherence logging with trend charts and weekly summaries

### For Nutritionists / Admins
- **Patient Management** — view all users, profiles, plans, and analytics
- **Plan Review & Feedback** — approve/revise AI-generated plans with comments and ratings
- **Plan Status Labels** — AI Generated → Under Review → Nutritionist Approved / Revised
- **Low-Adherence Alerts** — automated escalation when adherence < 50% for 7 days

### Automation (n8n)
- **New Plan Trigger** — creates a review task when a diet plan is generated
- **Low Adherence Trigger** — escalates patient cases with context-rich payloads
- **Google Sheets / Notion / Trello** — configurable task destinations

---

## Quick Start

### Prerequisites
- Python 3.11+ 
- Node.js 18+
- (Optional) n8n for workflow automation
- (Optional) OpenAI API key for AI-generated plans

### 1. Backend

```bash
cd backend

# Create & activate virtual environment (or use the existing one)
python3 -m venv ../.venv
source ../.venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings (the defaults work out of the box)

# Run the server
uvicorn app.main:app --reload --port 8000
```

The API is available at **http://localhost:8000** with interactive docs at **http://localhost:8000/docs**.

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (proxies /api to backend)
npm run dev
```

The app is available at **http://localhost:5173**.

### 3. n8n (Optional)

```bash
# Install n8n globally
npm install -g n8n

# Start n8n
n8n start

# Import the workflow files from n8n/workflows/ into the n8n UI
# Configure Google Sheets / Notion credentials as needed
```

---

## Default Accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Nutritionist | `nutritionist` | `nutri123` |

Create a new user account via the registration page.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/users/me` | Current user info |
| GET | `/api/users/` | List all users (admin/nutritionist) |
| POST | `/api/profiles/` | Create profile |
| GET | `/api/profiles/me` | Get my profile |
| PUT | `/api/profiles/me` | Update profile |
| POST | `/api/diet-plans/generate` | Generate AI diet plan |
| GET | `/api/diet-plans/` | List my plans |
| GET | `/api/diet-plans/{id}` | Get plan details |
| PATCH | `/api/diet-plans/{id}/status` | Update plan status |
| POST | `/api/feedback/` | Submit feedback |
| GET | `/api/feedback/plan/{id}` | Get feedback for plan |
| POST | `/api/progress/` | Log progress |
| GET | `/api/progress/` | List my progress logs |
| GET | `/api/progress/analytics` | Get my analytics |

Full interactive documentation: **http://localhost:8000/docs**

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Settings from .env
│   │   ├── database.py          # SQLAlchemy engine
│   │   ├── models/              # Database models
│   │   │   ├── user.py          # User (credentials, role)
│   │   │   ├── profile.py       # Profile (demographics, goals)
│   │   │   ├── diet_plan.py     # DietPlan (7-day plan JSON)
│   │   │   ├── feedback.py      # Feedback (nutritionist reviews)
│   │   │   └── progress_log.py  # ProgressLog (weight, adherence)
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── routers/             # API route handlers
│   │   │   ├── auth.py          # Register, login
│   │   │   ├── users.py         # User CRUD
│   │   │   ├── profiles.py      # Profile CRUD + nutrition engine
│   │   │   ├── diet_plans.py    # Plan generation & management
│   │   │   ├── feedback.py      # Nutritionist feedback
│   │   │   ├── progress.py      # Progress logging & analytics
│   │   │   └── webhooks.py      # n8n callback endpoints
│   │   ├── services/            # Business logic
│   │   │   ├── auth.py          # Authentication service
│   │   │   ├── nutrition.py     # BMR/TDEE/macro computation
│   │   │   ├── ai_diet.py       # AI plan generation + fallback
│   │   │   ├── analytics.py     # Progress analytics engine
│   │   │   └── automation.py    # n8n webhook integration
│   │   └── utils/
│   │       └── security.py      # JWT, password hashing, RBAC
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI (Navbar, Card, etc.)
│   │   ├── pages/               # Page views
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── DietPlansPage.jsx
│   │   │   ├── PlanDetailPage.jsx
│   │   │   ├── ProgressPage.jsx
│   │   │   └── NutritionistPage.jsx
│   │   ├── services/api.js      # Axios API client
│   │   └── context/AuthContext.jsx
│   └── vite.config.js
├── n8n/
│   └── workflows/
│       ├── new_plan_review.json
│       └── low_adherence_alert.json
└── README.md
```

---

## Nutrition Engine

The calorie computation follows the **Mifflin-St Jeor** equation:

- **Male BMR** = 10 × weight(kg) + 6.25 × height(cm) − 5 × age + 5
- **Female BMR** = 10 × weight(kg) + 6.25 × height(cm) − 5 × age − 161
- **TDEE** = BMR × activity multiplier (1.2 – 1.9)
- **Goal adjustment**: −500 kcal (loss) / +400 kcal (gain) / 0 (maintenance)
- **Minimum safe intake**: 1200 kcal/day

Macronutrient distribution adapts to the health goal (higher protein for weight loss).

---

## License

This project is developed as a graduation thesis project for NJUPT.
# AI-Powered-Diet-Consultant-Management-System
