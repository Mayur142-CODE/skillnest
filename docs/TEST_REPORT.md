# SkillNest Test Report (FS-031)

## 1. Test Environment

- **Operating System:** Windows (x64)
- **Runtime:** Node.js v22.12.0 (`node --experimental-sqlite --test`)
- **Framework:** Next.js 15.5.29 (App Router production build via `next start`)
- **Database:** Isolated temporary SQLite files under `tests/.tmp/` (preserving `data/skillnest.sqlite`)
- **Browser Verification:** Headless Chromium via Playwright 1.59.0 (desktop `1366×840` and mobile `375×812`)

---

## 2. Automated Test Suite Summary (`npm test`)

Command executed: `npm test` (`node --experimental-sqlite --test tests/*.test.mjs`)

- **Total Suites:** 4
- **Total Tests:** 17
- **Passed:** 17
- **Failed:** 0
- **Skipped:** 0

Suite 4 additionally verifies Railway production readiness (`scripts/start-server.mjs` binding `0.0.0.0:$PORT`, `/api/health`, automatic schema + seed initialization only when `users` is empty, preservation of custom lessons across server restarts, and `Secure` + `HttpOnly` cookies + CSRF origin checks over `x-forwarded-proto: https` / `x-forwarded-host`).

---

## 3. Detailed Test Case Matrix (T01–T28)

| ID | Test Case | Expected Result | Actual Result & Verification Method | Status |
| --- | --- | --- | --- | --- |
| T01 | Administrator login with valid credentials | `200 OK`, role `admin`, `HttpOnly` cookie set | Verified in `tests/skillnest.test.mjs` (`200 OK`, `HttpOnly` header present) & Chromium login | Pass |
| T02 | Invalid login credentials rejected | `401 Unauthorized`, no session cookie | Verified in `tests/skillnest.test.mjs` (`401 Unauthorized`, empty `Set-Cookie`) | Pass |
| T03 | Administrator creates valid draft lesson | `201 Created`, `status === 'Draft'` | Verified in `tests/skillnest.test.mjs` (`201 Created`, `Draft`) | Pass |
| T04 | Empty/invalid lesson data rejected on frontend | Inline errors shown; submission blocked | Verified unit validation (`validateLessonInput`) & Chromium `05-validation-error-state.png` | Pass |
| T05 | Invalid lesson data rejected by backend API | `400 Bad Request` with `fieldErrors` | Verified in `tests/skillnest.test.mjs` (`400`, `fieldErrors.title` & `duration_minutes`) | Pass |
| T06 | Draft lesson hidden from learners | Omitted from catalogue; `404` on direct access | Verified in `tests/skillnest.test.mjs` (`404` on `GET /api/learner/lessons/:id`) | Pass |
| T07 | Administrator publishes lesson | `200 OK`, `status === 'Published'` | Verified in `tests/skillnest.test.mjs` & Chromium UI (`Save & Publish`) | Pass |
| T08 | Published lesson appears in learner catalogue | Visible in `GET /api/learner/lessons` & UI | Verified in `tests/skillnest.test.mjs` & Chromium `08-training-catalogue.png` | Pass |
| T09 | Learner opens and reads published lesson | `200 OK`, formatted content displayed | Verified in `tests/skillnest.test.mjs` & Chromium `10-lesson-detail.png` | Pass |
| T10 | Learner marks lesson as completed | `201 Created`, UI updates to `Completed` | Verified in `tests/skillnest.test.mjs` & Chromium `11-completed-lesson-state.png` | Pass |
| T11 | Completion record stored in SQLite | Row present in `lesson_completions` | Queried SQLite `lesson_completions` directly in `tests/skillnest.test.mjs` (`count === 1`) | Pass |
| T12 | Completion survives page refresh | Reload still shows `is_completed === true` | Verified via API re-fetch & Chromium `page.reload()` | Pass |
| T13 | Completion survives logout and re-login | Logout invalidates old cookie; new login retains completion | Verified in `tests/skillnest.test.mjs` (old token `401`, new session shows history) | Pass |
| T14 | Completion survives application restart | Next.js process restart retains SQLite completion & session | Stopped & restarted `next start` child process in `tests/skillnest.test.mjs`; passed | Pass |
| T15 | Duplicate completion requests prevented | 2nd POST returns `200 OK` (`alreadyCompleted: true`); 1 DB row | Verified in `tests/skillnest.test.mjs` (`200 OK`, SQLite row count `=== 1`) | Pass |
| T16 | Learner cannot access administrator APIs | `403 Forbidden` on `/api/admin/*` | Verified `403` on `GET /api/admin/dashboard` & `POST /api/admin/lessons`, plus `/unauthorized` UI redirect | Pass |
| T17 | Unauthenticated requests rejected | `401 Unauthorized` on protected APIs | Verified `401` on `/api/auth/me`, `/api/admin/dashboard`, `/api/learner/dashboard` | Pass |
| T18 | Learner cannot access another learner's progress | `403 Forbidden` on `/api/admin/learners/:id/progress` | Verified in `tests/skillnest.test.mjs` (`403 Forbidden`) | Pass |
| T19 | Admin can view updated learner completion | Admin learner progress API/UI reflects new completion | Verified in `tests/skillnest.test.mjs` & Chromium `06-admin-learner-progress.png` | Pass |
| T20 | Empty training catalogue displays empty state | `0%` progress (no NaN) & clean empty state | Verified against isolated empty DB in `tests/skillnest.test.mjs` (`progressPercentage === 0`) | Pass |
| T21 | Search with no results displays empty state | Empty array & user-friendly Clear Filters UI | Verified via `?search=zzz_no_match_xyz` & Chromium `09-empty-state.png` | Pass |
| T22 | Administrator can edit a lesson | `PATCH /api/admin/lessons/:id` updates fields (`200`) | Verified title & duration update in `tests/skillnest.test.mjs` | Pass |
| T23 | Unpublished lesson becomes inaccessible to learners | `PATCH .../unpublish` makes learner GET return `404` | Verified in `tests/skillnest.test.mjs` | Pass |
| T24 | Lesson deletion follows documented DB policy | `DELETE` cascades `lesson_completions` in transaction | Verified `removedCompletionCount === 1` in `tests/skillnest.test.mjs` | Pass |
| T25 | Dashboard statistics match database records | Totals equal exact SQLite counts | Verified `12` lessons (`9` Published, `3` Draft), `5` learners, `24` completions | Pass |
| T26 | Mobile and desktop layouts work correctly | Zero horizontal overflow & zero console errors | Verified Chromium `1366×840` & `375×812` (`scrollWidth <= innerWidth`), 0 console/page errors | Pass |
| T27 | Application production build succeeds | `npm run build` & `npm run lint` exit `0` | Verified ESLint (`0` warnings/errors) & Next.js build (`13/13` routes) | Pass |
| T28 | Clean installation & idempotent seeding | Schema + double seed inserts 6 users, 12 lessons, 24 completions once | Verified in `tests/skillnest.test.mjs` (2nd seed inserts `0` duplicates) | Pass |

---

## 4. Defects Found & Fixed During Verification

1. **Missing App Icon Causing Browser Console 404:** During the initial Playwright check, headless Chromium logged a `404` console error when requesting a site icon. Added `src/app/icon.svg` matching the SkillNest brand mark, rebuilt, and re-verified `0` console errors across all routes.
2. **KPI Card Wrapping & Demo Credential Line Break Polish:** Visual review of `01-login-screen.png` and `02-admin-dashboard.png` showed the 6th admin KPI card wrapping onto a second row at `1366px` and `word-break: break-all` splitting demo passwords mid-word. Updated `.kpiGrid` (`minmax(168px, 1fr)`) and `.demoAccountCreds` (`overflow-wrap: anywhere`), rebuilt, and re-verified cleanly.

---

## 5. Final Test Summary

All automated unit, database, REST API, persistence, restart, authorization, lint, production build, and headless browser checks passed with **0 failures** after the final code edit.
