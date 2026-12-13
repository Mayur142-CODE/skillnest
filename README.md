# SkillNest — Training & Learning Management Portal

> **Learn. Grow. Achieve.**  
> **Assessment ID:** `FS-031` · **Domain:** Fullstack Development · **Organization:** SkillNest Learning Solutions *(Fictional / Synthetic Demo Environment)*

SkillNest is a standalone internal training catalogue prototype built with **Next.js (App Router)**, **React**, **Node.js Route Handlers**, **SQLite (`node:sqlite`)**, and **CSS Modules**. Administrators author, manage, and publish lessons while learners browse published modules, read formatted content, and record persistent completions.

---

## Problem Statement & Objectives

Organizations delivering internal training often struggle with ad-hoc documentation, no draft-to-publish review step, lack of learner progress visibility, and weak role separation. SkillNest solves this with a narrow, end-to-end training portal that:

- Separates **Administrator** authoring/monitoring workflows from **Learner** consumption/completion workflows.
- Enforces **server-side authentication & role authorization** using salted `scrypt` password hashes and database-backed `HttpOnly` session cookies.
- Validates all inputs on **both frontend and backend** and persists every lesson and completion record in a local **SQLite** database.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, JavaScript & JSX
- **Styling:** CSS custom properties & CSS Modules (zero external UI frameworks)
- **Backend APIs:** Next.js Route Handlers (`src/app/api/**`) on Node.js 22.12+
- **Database:** Local SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA foreign_keys = ON` and `WAL` mode
- **Testing & Verification:** Node.js built-in test runner (`node --test`) + Playwright headless Chromium verification
- **Version Control:** Git

---

## Key Features

### Administrator Portal (`/admin`)
- **Live SQLite Dashboard:** Total lessons, published vs. draft counts, total learners, total completions, overall completion rate, recently published lessons, recent learner activity, and lesson-wise completion statistics.
- **Lesson Management:** Create, edit, search, filter (category, difficulty, status), paginate, publish, unpublish (preserving completion history), and delete (with confirmation dialog disclosing `ON DELETE CASCADE` impact).
- **Learner Progress Monitoring:** View all learners' available, completed, and remaining lesson counts, completion percentages, last completion timestamps, and inspect individual learner histories.

### Learner Portal (`/learner`)
- **Personalized Dashboard:** Greeting, available/completed/remaining metrics, overall progress bar (`Completed published ÷ Total published × 100`, safe against zero division), *Continue Learning* queue, and *Recently Completed* list.
- **Training Catalogue:** Responsive card grid displaying strictly `Published` lessons with search and filters for category, difficulty, and completion status, plus clear empty states.
- **Lesson Detail & Completion:** Safely formatted lesson content (`LessonContentRenderer`) and idempotent **Mark as Completed** workflow persisted in SQLite (`UNIQUE(learner_id, lesson_id)`).
- **My Progress:** Personal completion history and remaining lessons list.

---

## Architecture & Folder Structure

```text
User Browser -> Next.js React UI -> Next.js API Route Handlers -> Auth & Validation -> Repository Logic -> SQLite Database
```

```text
FS031/
├── data/                       # Runtime SQLite storage (ignored by Git)
├── docs/
│   ├── screenshots/            # Verified desktop & mobile UI screenshots
│   ├── ACCEPTANCE_CHECKLIST.md # AC-01 to AC-10 traceability matrix
│   ├── API_DOCUMENTATION.md    # Endpoint contracts & status codes
│   ├── IMPLEMENTATION_NOTES.md # Architecture, ER & Mermaid diagrams
│   ├── RAILWAY_DEPLOYMENT.md   # Free-tier Railway deployment guide
│   ├── TEST_REPORT.md          # T01-T28 execution results
│   ├── THREE_DAY_PLAN.md       # Milestone execution log
│   └── VIVA_PREPARATION.md     # 32 technical Q&As
├── scripts/
│   ├── init-db.mjs             # SQLite schema initialization
│   ├── seed-db.mjs             # Idempotent synthetic data seeding
│   └── start-server.mjs        # Production launcher (0.0.0.0:$PORT + auto-init)
├── src/
│   ├── app/
│   │   ├── admin/              # Admin pages & role-protected layout
│   │   ├── api/                # REST Route Handlers (auth, admin, learner)
│   │   ├── learner/            # Learner pages & role-protected layout
│   │   ├── login/              # Sign-in page with synthetic demo autofill
│   │   ├── unauthorized/       # 403 unauthorized view
│   │   ├── globals.css         # Global design tokens
│   │   ├── icon.svg            # SkillNest vector app icon
│   │   ├── layout.js           # Root layout + ToastProvider
│   │   ├── not-found.js        # 404 view
│   │   └── page.js             # Role-aware root redirect
│   ├── components/             # Reusable React UI & CSS Modules
│   └── lib/
│       ├── repositories/       # Parameterized SQLite queries & transactions
│       ├── api-helpers.js      # Safe JSON & ID parsing
│       ├── auth.js             # Session lifecycle & role guards
│       ├── constants.js        # Domain enums & validation limits
│       ├── db.js               # Singleton DB connection & transaction helper
│       ├── format.js           # Deterministic UTC date formatting
│       ├── schema.js           # Relational DDL + constraints + indexes
│       ├── security.js         # scrypt hashing, SHA-256 tokens, CSRF check
│       ├── seed-data.js        # 6 users, 12 lessons, 24 completions
│       └── validation.js       # Shared client/server validation & progress math
├── submission/
│   └── FS-031_SkillNest_Presentation.pptx
├── tests/
│   └── skillnest.test.mjs      # Isolated unit, DB, API & restart test suite
├── .env.example
├── .gitignore
├── .node-version
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs
├── package.json
└── railway.json
```

---

## Setup & Execution Instructions

### Prerequisites
- **Node.js `>= 22.12.0`** (verified on `v22.12.0` with built-in `node:sqlite`)
- **npm** (`10.x`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
Defaults work out of the box. To customize database path or session TTL:
```bash
copy .env.example .env.local
```

### 3. Initialize & Seed SQLite Database
```bash
npm run db:setup
```
*(Or run `npm run db:init` and `npm run db:seed` individually. Seeding is idempotent and inserts 1 admin, 5 learners, 12 original lessons [9 Published, 3 Draft], and 24 synthetic completions.)*

### 4. Run Development Mode
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Production Mode
```bash
npm run build
npm run start
```
Open `http://localhost:3000`.

### 6. Run Linting & Automated Tests
```bash
npm run lint
npm test
```
`npm test` uses isolated temporary SQLite databases under `tests/.tmp/` so your demonstration database (`data/skillnest.sqlite`) stays untouched.

### 7. Free Live Deployment on Railway (₹0 Budget)
SkillNest includes [`railway.json`](railway.json), [`.node-version`](.node-version), [`scripts/start-server.mjs`](scripts/start-server.mjs), and `/api/health` for zero-cost deployment on Railway's Free plan with a persistent `/data` volume (`DATABASE_PATH=/data/skillnest.sqlite`). See [`docs/RAILWAY_DEPLOYMENT.md`](docs/RAILWAY_DEPLOYMENT.md) for exact step-by-step instructions.

---

## Synthetic Demonstration Accounts

All accounts use the reserved `.example.test` domain and synthetic passwords:

| Role | Name | Email | Password | Seeded Progress |
| --- | --- | --- | --- | --- |
| **Administrator** | Elena Vance | `admin@skillnest.example.test` | `AdminDemo!2026` | N/A |
| **Learner** | Maya Lin | `maya.lin@skillnest.example.test` | `LearnerDemo!2026` | 5 / 9 (56%) |
| **Learner** | Devon Brooks | `devon.brooks@skillnest.example.test` | `LearnerDemo!2026` | 7 / 9 (78%) |
| **Learner** | Priya Nair | `priya.nair@skillnest.example.test` | `LearnerDemo!2026` | 3 / 9 (33%) |
| **Learner** | Lucas Silva | `lucas.silva@skillnest.example.test` | `LearnerDemo!2026` | 9 / 9 (100%) |
| **Learner** | Nora Patel | `nora.patel@skillnest.example.test` | `LearnerDemo!2026` | 0 / 9 (0%) |

---

## Workflows & API Overview

- **Administrator Workflow:** Sign in → inspect dashboard KPIs (`/admin`) → create Draft or Published lesson (`/admin/lessons/new`) → publish/unpublish or edit (`/admin/lessons`) → monitor learners (`/admin/learners`).
- **Learner Workflow:** Sign in → check *Continue Learning* (`/learner`) → filter Training Catalogue (`/learner/catalogue`) → read lesson & click **Mark as Completed** (`/learner/lessons/:id`) → verify history (`/learner/progress`).
- **API Overview:** See [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) for all 14 REST endpoints (`/api/auth/*`, `/api/admin/*`, `/api/learner/*`).

---

## Screenshots

| Login Screen | Administrator Dashboard |
| --- | --- |
| ![Login Screen](docs/screenshots/01-login-screen.png) | ![Administrator Dashboard](docs/screenshots/02-admin-dashboard.png) |

| Learner Dashboard | Lesson Detail (Completed) |
| --- | --- |
| ![Learner Dashboard](docs/screenshots/07-learner-dashboard.png) | ![Completed Lesson](docs/screenshots/11-completed-lesson-state.png) |

All 12 captured screenshots (including validation errors, empty states, learner progress monitoring, and 375px mobile responsive layout) are stored in [`docs/screenshots/`](docs/screenshots/).

---

## Known Limitations & Future Improvements

- **Known Limitations:** Single-organization prototype without self-registration or email password resets; Node.js 22.12 emits an informational `ExperimentalWarning` for `node:sqlite`.
- **Future Improvements:** Short per-lesson knowledge quizzes, ordered multi-lesson onboarding tracks, CSV completion exports for administrators, and scheduled cleanup of expired session rows.
