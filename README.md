# ⚡ Adaptive AI Study Planner (High-Performance Academic Flow)

A full-stack, adaptive study scheduling web application that transforms messy syllabi, academic deadlines, and unstructured brain dumps into an optimized, clash-free calendar schedule with active recall testing and adaptive rescheduling.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **SQLite / SQLAlchemy**, and **Google GenAI (`gemini-2.5-flash`)**.

---

## 🏗️ Architecture & How It Works

```mermaid
graph TD
    A[Syllabus PDF / Raw Brain Dump] --> B[Gemini 2.5 Flash Structured Outputs]
    B --> C[Extracted Milestones & Deadlines]
    C --> D[Deterministic Backward Scheduler Engine]
    E[User Energy Profile: Peak Window & Blocked Slots] --> D
    D --> F[Zero-Overlap Calendar Blocks + 15% Buffer]
    F --> G[Interactive Dark Mode Dashboard]
    G --> H[Study Session Focus Modal + Pomodoro Timer]
    H --> I[Active Recall 5-Question Quiz]
    H --> J[Mark Topic Completed]
    J --> K[Auto-Injected Spaced Repetition 1d/3d/7d Reviews]
    G --> L[One-Tap 'Rescue My Week' Rescheduler]
    L --> D
```

Unlike simplistic planners that rely on large language models to perform unpredictable date/time arithmetic, **Adaptive Study Flow** uses a hybrid architecture:
1. **AI Semantic Parser (Gemini 2.5 Flash):** Handles messy text, syllabus PDFs, and generates 5-question active recall quizzes using structured JSON schemas.
2. **Deterministic Python Scheduler:** Allocates study sessions backward from deadlines, scores urgency, maps tasks to peak energy windows, preserves a 15% daily buffer, and guarantees zero overlaps with classes or commitments.

---

## 🌟 Core Features

### 1. Onboarding & Capacity Modeling
- **Daily Study Limit:** Configurable study capacity (e.g. 3.0 hrs/day) with an explicit **15% protected buffer zone** to protect against burnout.
- **Chronotype Peak Focus Windows:** Choose **Morning (08:00–12:00)**, **Afternoon (13:00–17:00)**, or **Night Owl (19:00–23:00)**. High-cognitive tasks (L3–L5) are automatically placed in this window.
- **Recurring Blocked Hours:** Protect recurring commitments (e.g., CS Labs, Gym, Athletics, Commute) so no study blocks are ever scheduled during those hours.

### 2. Zero-Friction Syllabus & Brain Dump Ingestion
- **AI Brain Dump:** Type or paste unstructured thoughts (*"OS midterm next Friday, DB lab due Wednesday night, free only after 6 PM"*). Gemini extracts structured tasks with cognitive loads, weights, and student availability constraints.
- **Syllabus PDF Ingestion:** Upload course syllabus documents to extract course metadata, exam dates, assignment weights, and estimated study hours with one click.
- **Sample Loaders:** Built-in sample chips and CS syllabi for zero-friction testing out of the box.

### 3. Deterministic Backward Scheduler & Spaced Repetition
- Calculates priority using:
  $$\text{Priority} = \left(\frac{10}{\Delta t_{\text{days}}}\right) \times \text{GradeWeight} \times \text{CognitiveLoad}$$
- Allocates study sessions backwards from deadlines without exceeding daily buffered capacities.
- **Automatic Spaced Repetition:** Marking a topic complete automatically injects **1-day, 3-day, and 7-day micro-review blocks (25–30 min)** into the calendar to flatten the Ebbinghaus forgetting curve.

### 4. One-Tap "Rescue My Week" Rescheduler
- Prominently displays an alert badge when overdue study blocks exist.
- Clicking **"Rescue My Week"** redistributes overdue work across upcoming available slots while respecting daily capacity limits and locked events.

### 5. Content-Aware Study Session Modal
- **Pomodoro Focus Timer:** 25-minute focus intervals and 5-minute break cycles with animated circular progress ring, start/pause/reset controls, and visual completion banners.
- **5-Question Active Recall Quiz:** Powered by Gemini 2.5 Flash, generating high-yield conceptual multiple-choice questions with instant scoring, answer validation, and detailed pedagogical explanations.

---

## 🛠️ Tech Stack

- **Frontend:**
  - Framework: [Next.js 14](https://nextjs.org/) (App Router)
  - Language: [TypeScript](https://www.typescriptlang.org/)
  - Styling: [Tailwind CSS](https://tailwindcss.com/) (high-contrast dark mode)
  - Icons: [Lucide React](https://lucide.dev/)
- **Backend:**
  - Framework: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.12, async endpoints)
  - ORM / Database: [SQLAlchemy 2.0](https://www.sqlalchemy.org/) with [SQLite](https://www.sqlite.org/) (ready for PostgreSQL)
  - Validation: [Pydantic v2](https://docs.pydantic.dev/)
  - PDF Parsing: `pypdf`
  - AI Engine: `google-genai` SDK (`gemini-2.5-flash`) with structured schema validation + offline heuristic fallback engine

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.12+

### 1. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows:
.\venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Optional: Add your GEMINI_API_KEY to .env for live Gemini 2.5 Flash mode.
# If omitted, the app runs in smart offline mode with high-yield curated models.

# Run the FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
The backend API and interactive OpenAPI documentation will be available at:
- **API Root:** `http://127.0.0.1:8000`
- **Swagger Docs:** `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
```bash
cd frontend

# Install npm dependencies
npm install

# Start Next.js development server
npm run dev

# Or build and run production server:
# npm run build
# npm run start
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 📡 API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check & Gemini mode status |
| `GET` | `/api/courses` | List enrolled courses |
| `POST` | `/api/courses` | Create a new course |
| `GET` | `/api/tasks` | Get academic tasks & deadlines |
| `PATCH` | `/api/tasks/{id}/toggle-complete` | Mark task complete & inject spaced repetition |
| `GET` | `/api/blocks` | Fetch scheduled study blocks |
| `PATCH` | `/api/blocks/{id}/toggle-complete` | Toggle study block completion |
| `GET` | `/api/profile` | Retrieve student energy profile & blocked hours |
| `PUT` | `/api/profile` | Update daily limit, peak window, and blocked slots |
| `POST` | `/api/ai/parse-braindump` | Parse messy natural language input into tasks |
| `POST` | `/api/ai/parse-syllabus` | Extract milestones from PDF / syllabus text |
| `POST` | `/api/ai/commit-tasks` | Save parsed tasks & execute backward scheduler |
| `POST` | `/api/ai/schedule` | Re-run deterministic backward scheduler |
| `POST` | `/api/ai/rescue` | One-tap "Rescue My Week" rescheduler |
| `POST` | `/api/ai/generate-quiz` | Generate 5-question active recall test |
| `POST` | `/api/ai/quizzes/{id}/submit` | Score quiz answers and return explanations |

---

## 🔒 License
MIT License. Built for students seeking effortless flow state and scientific mastery.
