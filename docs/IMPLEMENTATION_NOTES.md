# SkillNest Implementation Notes & Architecture (FS-031)

## 1. Official Assessment Overview

- **Assessment ID:** FS-031 (Individual Fullstack Development Assignment)
- **Project Name:** SkillNest (`SkillNest Learning Solutions` — *Learn. Grow. Achieve.*)
- **Core Objective:** Deliver a standalone, persistent internal training catalogue prototype where administrators author, manage, and publish lessons while learners browse published modules and record verified lesson completions.

---

## 2. Chosen Technical Approach & Stack Rationale

| Layer | Technology Choice | Rationale |
| --- | --- | --- |
| Frontend & SSR | Next.js 15 (App Router) + React 19 (JavaScript/JSX) | Co-locates server-rendered route guards, interactive client UI, and REST Route Handlers in a unified Node.js project without a separate Express server. |
| Styling | CSS & CSS Modules (`globals.css`, `ui.module.css`, `AppShell.module.css`, `login.module.css`) | Zero external UI framework overhead, scoped component styles, custom design tokens, and full responsive control. |
| Backend APIs | Next.js Route Handlers (`src/app/api/**`) | Provides REST-style JSON endpoints running on the Node.js runtime with direct SQLite access. |
| Persistence | Local SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) | Zero external database server, zero native C++ compilation dependencies on Windows, full ACID transactions, WAL concurrency, foreign key enforcement, and portable file storage (`data/skillnest.sqlite`). |
| Security & Auth | Node.js `node:crypto` (`scrypt` + `timingSafeEqual` + SHA-256 session tokens + HTTP-only cookies) | Industry-standard salted password hashing and database-backed sessions without third-party auth providers. |
| Testing | Node.js built-in test runner (`node --test`) + Playwright headless browser checks | Fast, isolated unit + HTTP API integration + restart-persistence + real Chrome UI testing. |

---

## 3. System Architecture

The application enforces strict separation of concerns across UI presentation, API route handlers, authentication/validation middleware, business repositories, and SQLite persistence.

```mermaid
flowchart LR
    U["User Browser (Admin / Learner)"] --> UI["Next.js React UI (App Router & CSS Modules)"]
    UI --> API["Next.js API Route Handlers (/api/*)"]
    API --> AV["Authentication, Role Guard, CSRF & Validation Layer"]
    AV --> BL["Repository & Business Logic (src/lib/repositories/lessons.js)"]
    BL --> DB[("Local SQLite Database (data/skillnest.sqlite)")]
```

---

## 4. Database Design & ER Diagram

Foreign key enforcement (`PRAGMA foreign_keys = ON`), Write-Ahead Logging (`PRAGMA journal_mode = WAL`), and busy timeouts (`PRAGMA busy_timeout = 5000`) are enabled on every database connection in `src/lib/schema.js` and `src/lib/db.js`.

```mermaid
erDiagram
    users ||--o{ lessons : "creates (created_by)"
    users ||--o{ lesson_completions : "completes (learner_id)"
    lessons ||--o{ lesson_completions : "tracked_in (lesson_id)"
    users ||--o{ sessions : "authenticates (user_id)"

    users {
        INTEGER id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT role
        TEXT created_at
        TEXT updated_at
    }

    lessons {
        INTEGER id PK
        TEXT title
        TEXT description
        TEXT content
        TEXT category
        TEXT difficulty
        INTEGER duration_minutes
        TEXT status
        INTEGER created_by FK
        TEXT created_at
        TEXT updated_at
        TEXT published_at
    }

    lesson_completions {
        INTEGER id PK
        INTEGER learner_id FK
        INTEGER lesson_id FK
        TEXT completed_at
    }

    sessions {
        INTEGER id PK
        TEXT token_hash UK
        INTEGER user_id FK
        TEXT expires_at
        TEXT created_at
        TEXT last_seen_at
    }
```

### Key Constraints & Indexes

- `users.email`: `UNIQUE COLLATE NOCASE` prevents duplicate accounts regardless of letter casing.
- `users.role`: `CHECK (role IN ('admin', 'learner'))`.
- `lessons`: `CHECK` constraints enforce valid lengths (`title` 3–120, `description` 10–500, `content` ≥ 20), duration range (`1`–`600`), categories, difficulty levels, and statuses (`Draft`, `Published`).
- `lesson_completions`: `UNIQUE (learner_id, lesson_id)` enforces at the storage layer that duplicate completion rows cannot be inserted, even under concurrent requests.
- `sessions.token_hash`: Stores only the SHA-256 hash of the cookie token (`UNIQUE`).
- **Indexes:** `idx_users_role`, `idx_lessons_status`, `idx_lessons_category`, `idx_lessons_difficulty`, `idx_lessons_published_at`, `idx_completions_learner`, `idx_completions_lesson`, `idx_completions_completed_at`, `idx_sessions_user`, `idx_sessions_expires`.

---

## 5. Workflows & Sequence Diagrams

### Administrator Workflow

```mermaid
flowchart TD
    A["Sign In (/login)"] --> B["Admin Dashboard (/admin)"]
    B --> C["Manage Lessons (/admin/lessons)"]
    B --> D["Learner Progress (/admin/learners)"]
    C --> E["Create Lesson (/admin/lessons/new)"]
    E --> F["Save as Draft or Save & Publish"]
    C --> G["Edit / Publish / Unpublish / Delete"]
    D --> H["Inspect Individual Learner (/admin/learners/:id)"]
```

### Learner Workflow

```mermaid
flowchart TD
    L1["Sign In (/login)"] --> L2["Learner Dashboard (/learner)"]
    L2 --> L3["Training Catalogue (/learner/catalogue)"]
    L2 --> L4["My Progress (/learner/progress)"]
    L3 --> L5["Open Published Lesson (/learner/lessons/:id)"]
    L5 --> L6["Read Content & Mark as Completed"]
    L6 --> L7["Persisted in SQLite & Dashboard Updated"]
```

### Lesson Publishing Sequence

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Admin UI
    participant API as PATCH /api/admin/lessons/:id/publish
    participant Auth as requireAdminApi + checkCsrf
    participant Repo as publishLesson()
    participant SQLite as SQLite (lessons)

    Admin->>UI: Click "Publish" on Draft lesson
    UI->>API: PATCH /api/admin/lessons/:id/publish
    API->>Auth: Verify Origin + Admin session cookie
    Auth-->>API: Authorized Admin
    API->>Repo: publishLesson(lessonId)
    Repo->>SQLite: BEGIN IMMEDIATE; UPDATE status='Published', published_at=now; COMMIT
    SQLite-->>Repo: Updated lesson row
    Repo-->>API: Lesson object
    API-->>UI: 200 OK { message, lesson }
    UI-->>Admin: Toast confirmation & Published badge; now visible in Learner Catalogue
```

### Lesson Completion Sequence

```mermaid
sequenceDiagram
    actor Learner
    participant UI as Lesson Detail Page
    participant API as POST /api/learner/lessons/:id/complete
    participant Auth as requireLearnerApi + checkCsrf
    participant Repo as markLessonCompleted()
    participant SQLite as SQLite (lesson_completions)

    Learner->>UI: Click "Mark as Completed"
    UI->>API: POST /api/learner/lessons/:id/complete
    API->>Auth: Verify Origin + Learner session cookie
    Auth-->>API: Authorized Learner (id from session)
    API->>Repo: markLessonCompleted(session.user.id, lessonId)
    Repo->>SQLite: Check lesson WHERE id=? AND status='Published'
    alt Lesson missing or Draft
        SQLite-->>Repo: Not found
        Repo-->>API: { found: false }
        API-->>UI: 404 Not Found
    else Published lesson exists
        Repo->>SQLite: Check existing (learner_id, lesson_id)
        alt Already completed
            Repo-->>API: { found: true, alreadyCompleted: true }
            API-->>UI: 200 OK (idempotent)
        else First completion
            Repo->>SQLite: INSERT INTO lesson_completions; COMMIT
            Repo-->>API: { found: true, alreadyCompleted: false }
            API-->>UI: 201 Created { completion, summary }
        end
    end
```

---

## 6. Important Business Logic & Policies

1. **Draft vs. Published Visibility:** New lessons default to `Draft`. Every learner-facing query (`listLearnerPublishedLessons`, `getLearnerLessonById`, `markLessonCompleted`) explicitly filters `status = 'Published'`. Direct API requests to a Draft lesson ID from a learner return `404 Not Found`.
2. **Unpublishing Policy (Preserve History):** Unpublishing sets `status = 'Draft'` and clears `published_at`, hiding the lesson from the learner catalogue while keeping existing `lesson_completions` rows intact. If republished later, learner completion history remains intact.
3. **Deletion Policy (`ON DELETE CASCADE`):** Deleting a lesson executes inside a SQLite transaction (`BEGIN IMMEDIATE ... COMMIT`), counts associated completions for reporting, and removes the lesson row. Foreign key `ON DELETE CASCADE` automatically cleans up `lesson_completions` rows so zero orphaned records remain. The UI displays a confirmation modal warning the administrator of the exact number of completion records that will be removed.
4. **Progress Calculation Formula:**
   $$\text{Progress \%} = \text{round}\left(\frac{\text{Completed currently published lessons}}{\text{Total currently published lessons}} \times 100\right)$$
   Implemented in `calculateProgressPercentage()` in `src/lib/validation.js` with an explicit guard returning `0` when `totalPublishedCount <= 0`, eliminating `NaN` or division-by-zero errors in empty catalogues.

---

## 7. Security Controls

- **Password Storage:** `scrypt` (`N=16384, r=8, p=1`, 64-byte key, 16-byte random salt) verified with `crypto.timingSafeEqual`.
- **Sessions:** 256-bit random tokens; SHA-256 hashes stored in `sessions` table with `expires_at` expiration checks and `HttpOnly`, `SameSite=Lax`, `Path=/` cookies (`Secure` enabled automatically when served over HTTPS).
- **Authorization:** Server-side `layout.js` redirects unauthorized page visits (`/login` or `/unauthorized`), and every API Route Handler invokes `requireAdminApi()` or `requireLearnerApi()`. User identity is always derived from the verified session—never from client-supplied IDs.
- **CSRF / Origin Defense:** `checkCsrf(request)` rejects `Sec-Fetch-Site: cross-site` and mismatched `Origin` headers on all `POST`, `PATCH`, and `DELETE` endpoints.
- **SQL Injection & XSS Defense:** Every SQL statement uses bound `?` parameters via `db.prepare(...)`. Lesson content is rendered via `LessonContentRenderer` into React JSX elements without `dangerouslySetInnerHTML`.

---

## 8. Challenges & Solutions

| Challenge | Solution |
| --- | --- |
| Installing native SQLite drivers (`better-sqlite3`) on Windows machines without C++ Build Tools | Leveraged Node.js 22.12+'s built-in `node:sqlite` (`DatabaseSync`) with Next.js webpack externalization (`commonjs node:sqlite`), removing all C++ build tool requirements while retaining full native SQLite WAL & foreign key enforcement. |
| React hydration warnings from locale-specific timestamps | Standardized date formatting in `src/lib/format.js` with `Intl.DateTimeFormat('en-US', { ..., timeZone: 'UTC' })` so SSR and browser rendering always produce identical text. |
| Avoiding test contamination of the demo database | Made `DATABASE_PATH` configurable via environment variable; all automated unit, API, and browser verification suites run against isolated temporary `.sqlite` files under `tests/.tmp/`. |

---

## 9. Assumptions & Known Limitations

- Single-organization internal prototype; user self-registration and password reset email workflows are intentionally excluded per narrow FS-031 scope.
- Session cleanup deletes expired rows lazily on validation or login rather than via an external cron daemon.
- Node.js 22.12 prints an informational `ExperimentalWarning` for `node:sqlite`; this does not affect functionality or API responses.
