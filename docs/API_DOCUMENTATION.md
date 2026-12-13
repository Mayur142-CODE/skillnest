# SkillNest REST API Documentation (FS-031)

All endpoints are implemented as Next.js App Router Route Handlers under `src/app/api/` and return `application/json` responses.

## Common Status Codes & Error Format

- `200 OK` — Successful read, update, publish/unpublish, delete, or idempotent completion.
- `201 Created` — New lesson or new completion record created.
- `400 Bad Request` — Validation failure, invalid ID parameter, invalid filter enum, or malformed JSON.
- `401 Unauthorized` — Missing, invalid, or expired session cookie, or invalid login credentials.
- `403 Forbidden` — Authenticated user lacks required role (`admin` vs `learner`) or failed CSRF Origin check.
- `404 Not Found` — Requested lesson or learner does not exist (or lesson is a `Draft` requested by a learner).
- `500 Internal Server Error` — Unexpected server error (safe generic message returned without leaking stack traces).

Standard error envelope:
```json
{
  "error": "Human-readable error description",
  "fieldErrors": {
    "title": "Title must be between 3 and 120 characters."
  }
}
```

---

## 1. Authentication Endpoints

### `POST /api/auth/login`
- **Required Role:** Public
- **Request Body:**
```json
{
  "email": "admin@skillnest.example.test",
  "password": "AdminDemo!2026"
}
```
- **Validation Rules:** Valid email format required (trimmed, lowercase); password must be non-empty and not whitespace-only.
- **Response (`200 OK`):** Sets `HttpOnly` `skillnest_session` cookie.
```json
{
  "message": "Signed in successfully.",
  "user": {
    "id": 1,
    "name": "Elena Vance",
    "email": "admin@skillnest.example.test",
    "role": "admin"
  }
}
```
- **Error Codes:** `400`, `401`, `403` (CSRF), `500`.

### `POST /api/auth/logout`
- **Required Role:** Public / Authenticated
- **Request Body:** None
- **Response (`200 OK`):** Deletes session row from SQLite and expires the session cookie.
```json
{
  "message": "Signed out successfully."
}
```

### `GET /api/auth/me`
- **Required Role:** Any authenticated user (`admin` or `learner`)
- **Response (`200 OK`):**
```json
{
  "user": {
    "id": 2,
    "name": "Maya Lin",
    "email": "maya.lin@skillnest.example.test",
    "role": "learner"
  },
  "expiresAt": "2026-12-14T08:00:00.000Z"
}
```
- **Error Codes:** `401`, `500`.

---

## 2. Administrator Endpoints

All `/api/admin/*` routes enforce `requireAdminApi()` (`401` if unauthenticated, `403` if signed in as a `learner`).

### `GET /api/admin/dashboard`
- **Required Role:** `admin`
- **Response (`200 OK`):**
```json
{
  "metrics": {
    "totalLessons": 12,
    "publishedLessons": 9,
    "draftLessons": 3,
    "totalLearners": 5,
    "totalCompletions": 24,
    "publishedCompletions": 24,
    "overallCompletionRate": 53
  },
  "recentlyPublishedLessons": [],
  "recentLearnerActivity": [],
  "lessonStats": []
}
```

### `GET /api/admin/lessons`
- **Required Role:** `admin`
- **Query Parameters:** `search`, `category`, `difficulty`, `status` (`Draft` | `Published`), `page`, `pageSize`
- **Response (`200 OK`):**
```json
{
  "lessons": [],
  "pagination": {
    "total": 12,
    "page": 1,
    "pageSize": 12,
    "totalPages": 1
  }
}
```
- **Error Codes:** `400` (invalid filter enum), `401`, `403`, `500`.

### `POST /api/admin/lessons`
- **Required Role:** `admin`
- **Request Body:**
```json
{
  "title": "API Security Testing Workshop",
  "description": "Practice validating inputs, checking role boundaries, and verifying status codes.",
  "content": "## Overview\nDetailed instructional content with at least 20 characters.",
  "category": "Cybersecurity",
  "difficulty": "Intermediate",
  "duration_minutes": 35,
  "status": "Draft"
}
```
- **Validation Rules:**
  - `title`: 3–120 non-whitespace characters
  - `description`: 10–500 non-whitespace characters
  - `content`: ≥ 20 non-whitespace characters (max 50,000)
  - `duration_minutes`: integer `1`–`600`
  - `category`: `Web Development` | `Programming Fundamentals` | `Cybersecurity` | `Database Management` | `Professional Skills`
  - `difficulty`: `Beginner` | `Intermediate` | `Advanced`
  - `status`: optional; defaults to `Draft`; allowed: `Draft` | `Published`
- **Response (`201 Created`):** `{ "message": "...", "lesson": { ... } }`
- **Error Codes:** `400`, `401`, `403`, `500`.

### `GET /api/admin/lessons/:id`
- **Required Role:** `admin`
- **Response (`200 OK`):** `{ "lesson": { ... } }`
- **Error Codes:** `400` (invalid ID), `401`, `403`, `404`.

### `PATCH /api/admin/lessons/:id`
- **Required Role:** `admin`
- **Request Body:** Partial or full subset of validated lesson fields (`title`, `description`, `content`, `category`, `difficulty`, `duration_minutes`, `status`).
- **Response (`200 OK`):** `{ "message": "Lesson updated successfully.", "lesson": { ... } }`
- **Error Codes:** `400`, `401`, `403`, `404`.

### `DELETE /api/admin/lessons/:id`
- **Required Role:** `admin`
- **Behavior:** Deletes the lesson and cascades deletion to associated `lesson_completions` rows inside a transaction.
- **Response (`200 OK`):**
```json
{
  "message": "Lesson \"...\" deleted successfully.",
  "deleted": {
    "id": 13,
    "title": "...",
    "removedCompletionCount": 1
  }
}
```
- **Error Codes:** `400`, `401`, `403`, `404`.

### `PATCH /api/admin/lessons/:id/publish`
- **Required Role:** `admin`
- **Response (`200 OK`):** `{ "message": "Lesson published and is now visible in the learner catalogue.", "lesson": { ... } }`
- **Error Codes:** `400`, `401`, `403`, `404`.

### `PATCH /api/admin/lessons/:id/unpublish`
- **Required Role:** `admin`
- **Behavior:** Reverts lesson status to `Draft`, hiding it from learners without deleting historical `lesson_completions` rows.
- **Response (`200 OK`):** `{ "message": "Lesson unpublished. Historical completion records have been preserved.", "lesson": { ... } }`
- **Error Codes:** `400`, `401`, `403`, `404`.

### `GET /api/admin/learners`
- **Required Role:** `admin`
- **Response (`200 OK`):** Returns `totalAvailableLessons`, `learners` summary list, and `lessonStats`.

### `GET /api/admin/learners/:id/progress`
- **Required Role:** `admin`
- **Response (`200 OK`):** Returns individual `learner`, `summary`, `completedLessons`, and `pendingLessons`.
- **Error Codes:** `400` (invalid ID), `401`, `403`, `404` (non-existent or non-learner ID).

---

## 3. Learner Endpoints

All `/api/learner/*` routes enforce `requireLearnerApi()` (`401` if unauthenticated, `403` if signed in as an `admin`) and derive the acting `learner_id` strictly from the verified session.

### `GET /api/learner/dashboard`
- **Required Role:** `learner`
- **Response (`200 OK`):** Returns `learner`, `summary`, `continueLearning`, `recentlyCompleted`, and `catalogue` (published lessons only).

### `GET /api/learner/lessons`
- **Required Role:** `learner`
- **Query Parameters:** `search`, `category`, `difficulty`, `completionStatus` (`completed` | `incomplete`)
- **Response (`200 OK`):** `{ "lessons": [ ... ] }` (strictly `status = 'Published'`).
- **Error Codes:** `400`, `401`, `403`, `500`.

### `GET /api/learner/lessons/:id`
- **Required Role:** `learner`
- **Response (`200 OK`):** `{ "lesson": { ..., "is_completed": false, "completed_at": null } }`
- **Error Codes:** `400`, `401`, `403`, `404` (missing or `Draft` lesson).

### `POST /api/learner/lessons/:id/complete`
- **Required Role:** `learner`
- **Behavior:** Verifies lesson is `Published`, inserts `(learner_id, lesson_id)` idempotently inside a transaction, and returns updated progress summary.
- **Response:** `201 Created` on first completion (`alreadyCompleted: false`) or `200 OK` on repeated requests (`alreadyCompleted: true`).
```json
{
  "message": "Lesson marked as completed.",
  "alreadyCompleted": false,
  "completion": {
    "id": 25,
    "learner_id": 2,
    "lesson_id": 10,
    "completed_at": "2026-12-13T08:16:00.000Z"
  },
  "summary": {
    "totalAvailableLessons": 10,
    "completedLessons": 6,
    "remainingLessons": 4,
    "progressPercentage": 60
  }
}
```
- **Error Codes:** `400`, `401`, `403`, `404` (missing or `Draft` lesson).

### `GET /api/learner/progress`
- **Required Role:** `learner`
- **Response (`200 OK`):** Returns `learner`, `summary`, `completedHistory`, and `incompleteLessons`.
