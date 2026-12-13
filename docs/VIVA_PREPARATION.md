# SkillNest Viva & Technical Evaluation Preparation (FS-031)

This guide contains 32 project-specific technical questions and concise, accurate explanations referencing the exact files, tables, and design decisions implemented in SkillNest.

---

## Next.js & App Router

**1. Why did you choose Next.js App Router instead of a separate Express backend + React SPA?**
Next.js App Router unifies React UI pages, server-side route protection (`layout.js`), and backend JSON APIs (`src/app/api/**`) in one Node.js runtime. This eliminates CORS complexity, avoids maintaining two servers/build pipelines, and keeps session cookie handling straightforward.

**2. How does SkillNest combine Server Components and Client Components?**
Portal layouts (`src/app/admin/layout.js` and `src/app/learner/layout.js`) and page entry wrappers are Server Components that read the HTTP-only session cookie via `getCurrentSession()` before rendering any portal HTML. Interactive views (`AdminDashboardClient.jsx`, `AdminLessonsClient.jsx`, `TrainingCatalogueClient.jsx`, `LessonDetailClient.jsx`, `LessonForm.jsx`, `LoginClient.jsx`) are `'use client'` components that manage form state, filters, loading skeletons, and REST API mutations.

**3. Why do dynamic Next.js 15 Route Handlers and pages use `await context.params` and `export const dynamic = 'force-dynamic'`?**
In Next.js 15, `params` in dynamic routes (such as `[id]`) is asynchronous and must be awaited. Setting `export const dynamic = 'force-dynamic'` on authenticated pages ensures Next.js never serves stale cached HTML across user sessions or database updates.

**4. How does the root route `/` decide where to send visitors?**
`src/app/page.js` calls `getCurrentSession()` on the server. Unauthenticated visitors are redirected to `/login`, administrators to `/admin`, and learners to `/learner`.

---

## React & Frontend Architecture

**5. How are reusable UI patterns structured without an external UI library?**
Shared primitives live in `src/components/`: `AppShell.jsx` (navigation + mobile drawer + logout), `LessonForm.jsx` (shared create/edit form), `StatusBadge.jsx`, `ProgressBar.jsx`, `ConfirmDialog.jsx`, `EmptyState.jsx`, `LessonContentRenderer.jsx`, and `ToastProvider.jsx`, styled with CSS custom properties in `src/app/globals.css` and scoped CSS Modules (`ui.module.css`, `AppShell.module.css`, `login.module.css`).

**6. How did you prevent accidental duplicate form submissions and double clicks?**
Every mutation component (`LoginClient`, `LessonForm`, `AdminLessonsClient`, `ConfirmDialog`, `LessonDetailClient`) tracks an in-flight boolean (`submitting`, `busyId`, `deleting`, `completing`), ignores repeated clicks while in progress, and disables the submit button with a clear status label (`Saving...`, `Recording Completion...`).

**7. How did you avoid React hydration mismatches when formatting dates?**
In `src/lib/format.js`, dates use `Intl.DateTimeFormat('en-US', { ..., timeZone: 'UTC' })` so server-side rendering and client-side hydration produce identical strings regardless of machine timezone.

---

## Node.js & SQLite Persistence

**8. Why did you use Node.js built-in `node:sqlite` (`DatabaseSync`) instead of `better-sqlite3` or an external database?**
The assessment specifies local SQLite persistence without external DB servers. `node:sqlite` is built directly into Node.js 22.12+, requires zero C++ build tools on Windows, supports WAL mode, foreign keys, and prepared statements, and is marked external in `next.config.mjs` (`commonjs node:sqlite`).

**9. How does `src/lib/db.js` manage database connections and transactions?**
`getDb()` caches a singleton `DatabaseSync` instance on `globalThis.__skillnestDb` keyed by the resolved `DATABASE_PATH`, creating the parent folder if needed and running `initializeSchema(db)` (`PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000`). Multi-step writes use `runTransaction(db, fn)` wrapped in `BEGIN IMMEDIATE ... COMMIT` with automatic `ROLLBACK` on error.

**10. How do you ensure tests do not overwrite the demonstration database?**
`getDatabasePath()` reads `process.env.DATABASE_PATH`, defaulting to `./data/skillnest.sqlite`. Automated tests (`tests/skillnest.test.mjs`) point `DATABASE_PATH` to isolated temporary files under `tests/.tmp/` and clean them up afterward.

---

## REST APIs & Database Design

**11. How are your REST endpoints organized and what HTTP status codes do they return?**
Endpoints are grouped under `/api/auth/*`, `/api/admin/*`, and `/api/learner/*`. They return `200 OK` (reads, updates, idempotent completion), `201 Created` (new lesson or first completion), `400 Bad Request` (validation or invalid IDs), `401 Unauthorized` (unauthenticated/bad login), `403 Forbidden` (wrong role/CSRF mismatch), `404 Not Found` (missing resource or Draft lesson requested by learner), and `500 Internal Server Error` (safe generic message).

**12. Explain the four relational tables and their relationships.**
`users` stores administrators and learners. `lessons` stores training modules with `created_by REFERENCES users(id) ON DELETE RESTRICT`. `lesson_completions` is a junction table with `learner_id REFERENCES users(id) ON DELETE CASCADE` and `lesson_id REFERENCES lessons(id) ON DELETE CASCADE`. `sessions` stores active session hashes with `user_id REFERENCES users(id) ON DELETE CASCADE`.

**13. Why is there a `UNIQUE (learner_id, lesson_id)` constraint on `lesson_completions`?**
It guarantees at the SQLite storage layer that a learner can never accumulate duplicate completion rows for the same lesson, reinforcing the idempotent transaction logic in `markLessonCompleted()`.

**14. What happens to completion records when a lesson is unpublished vs. deleted?**
Unpublishing (`PATCH /api/admin/lessons/:id/unpublish`) sets `status = 'Draft'` and clears `published_at`, hiding the lesson from learners while preserving historical rows in `lesson_completions`. Deleting (`DELETE /api/admin/lessons/:id`) removes the lesson inside a transaction and cascades deletion to its `lesson_completions` rows via `ON DELETE CASCADE` so no orphaned records remain.

**15. Why are dashboard metrics calculated via SQL queries instead of stored counter columns?**
Computing counts dynamically with `COUNT`, `SUM(CASE WHEN ...)`, and `GROUP BY` ensures dashboard totals and completion rates always match the true database state and never drift out of sync when lessons are published, unpublished, or deleted.

**16. How are database indexes used in SkillNest?**
`src/lib/schema.js` creates indexes on `users(role)`, `lessons(status)`, `lessons(category)`, `lessons(difficulty)`, `lessons(published_at)`, `lesson_completions(learner_id)`, `lesson_completions(lesson_id)`, `lesson_completions(completed_at)`, `sessions(user_id)`, and `sessions(expires_at)` to speed up filtered catalogue queries, progress joins, and session lookups.

---

## Authentication, Authorization & Sessions

**17. How are user passwords stored and verified?**
`src/lib/security.js` hashes passwords with Node's `crypto.scryptSync` (`N=16384, r=8, p=1`, 64-byte derived key) and a unique 16-byte random salt per user, stored as `scrypt$16384$8$1$<salt>$<hash>`. Verification uses `crypto.timingSafeEqual` to prevent timing attacks.

**18. How does session management work and why do sessions survive server restarts?**
On login, `createSession()` generates a 256-bit random token (`crypto.randomBytes(32)`), stores only its SHA-256 hash (`token_hash`) and `expires_at` timestamp in the SQLite `sessions` table, and sets an `HttpOnly`, `SameSite=Lax` cookie. Because sessions live in SQLite rather than server memory, valid sessions survive Next.js server restarts.

**19. Why do you hash the session token before storing it in SQLite?**
If someone inspects the SQLite file, storing only `sha256(token)` prevents them from reading raw bearer tokens and hijacking active user sessions.

**20. How are cookie security flags configured for local vs. HTTPS production environments?**
`getSessionCookieOptions()` sets `httpOnly: true`, `sameSite: 'lax'`, and `path: '/'`, and enables `secure: true` when `x-forwarded-proto` is `https`, `APP_ORIGIN` starts with `https://`, or `COOKIE_SECURE=true`. This protects production HTTPS traffic while allowing local HTTP testing on `http://localhost:3000`.

**21. How do you enforce authorization so learners cannot access admin APIs or another learner's progress?**
Every `/api/admin/*` route calls `requireAdminApi()`, and every `/api/learner/*` route calls `requireLearnerApi()`. Furthermore, learner queries always use `session.user.id` derived from the verified cookie—never a query param or body `learnerId`—so a learner can never read or modify another learner's progress.

**22. What happens when a learner tries to visit `/admin` directly in the browser?**
`src/app/admin/layout.js` checks `session.user.role !== 'admin'` on the server and immediately executes `redirect('/unauthorized')` before any admin component renders.

---

## Validation & Security Defenses

**23. Why validate input on both the frontend and backend?**
Shared validation in `src/lib/validation.js` gives immediate inline feedback in React forms (`LessonForm`, `LoginClient`), while backend validation inside every Route Handler ensures direct `curl`/API requests cannot bypass length, integer range, enum, or whitespace rules.

**24. How do you reject whitespace-only input and invalid numeric durations?**
`normalizeText()` trims strings before checking min/max lengths, so `"   "` becomes `""` and fails required checks. Duration validation parses strings with `/^-?\d+$/` and checks `Number.isInteger(n) && n >= 1 && n <= 600`, rejecting `0`, negatives, decimals like `12.5`, and values above `600`.

**25. How is SQL injection prevented across search and filter queries?**
All queries use prepared statements (`db.prepare(...)`) with bound `?` placeholders. For `LIKE` searches, `escapeLikeTerm()` escapes `\`, `%`, and `_` with `ESCAPE '\'` so special characters in search terms are treated strictly as literal text.

**26. How do you protect against XSS and CSRF?**
XSS is prevented because React automatically escapes rendered text and `LessonContentRenderer.jsx` converts lesson markdown-style headings/lists into React elements without `dangerouslySetInnerHTML`. CSRF on state-changing requests (`POST`, `PATCH`, `DELETE`) is defended by `SameSite=Lax` cookies plus `verifyRequestOrigin()` in `checkCsrf()`, which rejects `Sec-Fetch-Site: cross-site` and mismatched `Origin` headers with `403 Forbidden`.

---

## Business Logic & Testing

**27. How do you guarantee Draft lessons remain hidden from learners?**
All learner queries (`listLearnerPublishedLessons`, `getLearnerLessonById`, `markLessonCompleted`) include `status = 'Published'` in SQL `WHERE` clauses. Even if a learner guesses a Draft lesson's numeric ID, `GET /api/learner/lessons/:id` and `POST /api/learner/lessons/:id/complete` return `404 Not Found`.

**28. How is learner completion idempotency implemented?**
Inside `markLessonCompleted()`, a `BEGIN IMMEDIATE` transaction checks if `(learner_id, lesson_id)` already exists in `lesson_completions`. If found, it returns `alreadyCompleted: true` with `200 OK` without creating a duplicate row; if not found, it inserts the row and returns `201 Created`.

**29. How is learner progress calculated when zero lessons are published?**
`calculateProgressPercentage(completed, total)` returns `0` immediately when `!total || total <= 0`, preventing division by zero (`NaN`), as verified by automated test `T20`.

**30. How do you verify persistence across refresh, logout/login, and server restart?**
`tests/skillnest.test.mjs` performs a full HTTP lifecycle against a real Next.js production server: completes a lesson (`T10`), re-queries after simulated refresh (`T12`), logs out and back in (`T13`), terminates and restarts the Next.js server process (`T14`), and confirms the completion remains stored in SQLite and returned by the API.

**31. What happens in the UI when search returns zero results or the catalogue is empty?**
`AdminLessonsClient`, `AdminLearnersClient`, and `TrainingCatalogueClient` render the `EmptyState` component with context-aware messaging and a one-click `Clear Filters` button when filters are active, rather than showing a blank table or broken grid.

**32. How is `npm run db:seed` made safe to run multiple times?**
`seedDatabase(db)` checks for existing users by `email`, lessons by `lower(title)`, and uses `INSERT OR IGNORE` for `lesson_completions`. Running `npm run db:seed` a second time inserts `0` duplicate records, verified by test `T28`.
