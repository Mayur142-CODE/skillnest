import { hashPassword } from './security.js';
import { LESSON_STATUSES, USER_ROLES } from './constants.js';
import { runTransaction } from './db.js';

export const DEMO_USERS = [
  {
    name: 'Elena Vance',
    email: 'admin@skillnest.example.test',
    password: 'AdminDemo!2026',
    role: USER_ROLES.ADMIN,
  },
  {
    name: 'Maya Lin',
    email: 'maya.lin@skillnest.example.test',
    password: 'LearnerDemo!2026',
    role: USER_ROLES.LEARNER,
  },
  {
    name: 'Devon Brooks',
    email: 'devon.brooks@skillnest.example.test',
    password: 'LearnerDemo!2026',
    role: USER_ROLES.LEARNER,
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@skillnest.example.test',
    password: 'LearnerDemo!2026',
    role: USER_ROLES.LEARNER,
  },
  {
    name: 'Lucas Silva',
    email: 'lucas.silva@skillnest.example.test',
    password: 'LearnerDemo!2026',
    role: USER_ROLES.LEARNER,
  },
  {
    name: 'Nora Patel',
    email: 'nora.patel@skillnest.example.test',
    password: 'LearnerDemo!2026',
    role: USER_ROLES.LEARNER,
  },
];

export const DEMO_LESSONS = [
  {
    title: 'Introduction to HTML and CSS',
    description:
      'Build semantic web page structures with HTML5 elements and style responsive layouts using modern CSS.',
    category: 'Web Development',
    difficulty: 'Beginner',
    duration_minutes: 25,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-10T09:00:00.000Z',
    content: `## Lesson Overview
HyperText Markup Language (HTML) and Cascading Style Sheets (CSS) form the foundation of every web interface. HTML defines document meaning and hierarchy, while CSS controls visual presentation, spacing, typography, and responsive layout.

## Learning Objectives
- Structure documents using semantic landmarks such as header, nav, main, section, and footer.
- Apply the CSS box model including margin, border, padding, and box-sizing.
- Create responsive page grids using Flexbox and CSS Grid without relying on heavy frameworks.

## Core Concepts
Semantic tags communicate structure to both browsers and assistive technologies. Instead of wrapping every block in generic div containers, choose elements that describe the role of the content: headings in sequential order (h1 to h3), buttons for actions, and anchors for navigation.

When writing CSS, define design tokens using custom properties on :root so colors, spacing scales, and font sizes remain consistent across components. Combine mobile-first base rules with targeted media queries to keep layouts readable on phones, tablets, and wide monitors.

## Practical Exercise
1. Create a profile card using an article element, a heading, a short summary paragraph, and an accessible action button.
2. Apply padding of 24px, a 1px border, rounded corners, and a Flexbox layout that stacks vertically below 640px.`,
  },
  {
    title: 'JavaScript Fundamentals',
    description:
      'Master variables, functions, arrays, objects, and asynchronous control flow in modern JavaScript.',
    category: 'Programming Fundamentals',
    difficulty: 'Beginner',
    duration_minutes: 35,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-12T10:30:00.000Z',
    content: `## Lesson Overview
JavaScript powers interactive web interfaces and server-side Node.js services. Understanding core language mechanics helps you write predictable, maintainable code across the entire fullstack application.

## Learning Objectives
- Choose between const and let to prevent accidental variable reassignment.
- Transform structured collections cleanly using map, filter, and reduce.
- Handle asynchronous operations reliably with async/await and try/catch blocks.

## Core Concepts
Prefer const by default for bindings that do not change reference, and use let only when a value must be reassigned inside loops or state transitions. Pure functions—which take inputs and return outputs without mutating shared state—are easier to reason about and test.

When fetching data from an API, always check response.ok before parsing JSON, and handle network or validation failures explicitly so users see actionable error messages rather than silent failures.

## Practical Exercise
1. Write a function that takes an array of training lessons and returns only published items sorted by duration.
2. Wrap an async fetch call in try/catch and return a structured error object when the request fails.`,
  },
  {
    title: 'Understanding REST APIs',
    description:
      'Design predictable HTTP endpoints using resource-oriented URLs, status codes, and JSON payloads.',
    category: 'Web Development',
    difficulty: 'Intermediate',
    duration_minutes: 30,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-14T11:15:00.000Z',
    content: `## Lesson Overview
Representational State Transfer (REST) provides a consistent architectural style for client-server communication over HTTP. Well-designed APIs separate concerns cleanly and make backend behavior self-explanatory.

## Learning Objectives
- Map CRUD operations accurately to GET, POST, PATCH, and DELETE HTTP methods.
- Return standard status codes such as 200, 201, 400, 401, 403, 404, and 409.
- Design idempotent endpoints that safely tolerate repeated client requests.

## Core Concepts
Every API route should validate incoming data before touching the database. Never trust client-supplied identifiers or roles; derive the acting user from a verified server-side session and enforce role checks on every protected route handler.

Consistent JSON envelopes—for example returning { data } or { error, fieldErrors }—allow frontend views to render inline field validation and toast alerts uniformly without brittle string parsing.

## Practical Exercise
1. Trace how a PATCH request updates a single lesson field without overwriting untouched columns.
2. Design a completion endpoint that returns 200 OK cleanly when called twice for the same learner and lesson.`,
  },
  {
    title: 'Introduction to SQLite',
    description:
      'Store relational records locally with SQLite tables, parameterized queries, and transactional writes.',
    category: 'Database Management',
    difficulty: 'Beginner',
    duration_minutes: 25,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-16T08:45:00.000Z',
    content: `## Lesson Overview
SQLite is an embedded, serverless relational database engine that stores an entire database in a single portable file on disk. It provides full ACID transactions and standard SQL querying without external database infrastructure.

## Learning Objectives
- Define tables with primary keys, NOT NULL constraints, and CHECK rules.
- Enable PRAGMA foreign_keys = ON to enforce referential integrity across tables.
- Use prepared statements and parameterized placeholders (?) to eliminate SQL injection risks.

## Core Concepts
Unlike external database servers, SQLite runs inside the application process and writes directly to a local file. Enabling Write-Ahead Logging (WAL) improves concurrent read performance while keeping writes atomic.

Never interpolate user input directly into SQL strings. Always pass values through bound parameters so SQLite treats input strictly as data rather than executable SQL syntax.

## Practical Exercise
1. Write a parameterized SELECT query that filters published lessons by category and search keyword.
2. Wrap two related INSERT and UPDATE statements inside a single transaction so neither succeeds alone.`,
  },
  {
    title: 'Git and GitHub Essentials',
    description:
      'Track code history cleanly with meaningful commits, .gitignore rules, branching, and pull requests.',
    category: 'Professional Skills',
    difficulty: 'Beginner',
    duration_minutes: 20,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-18T14:00:00.000Z',
    content: `## Lesson Overview
Version control is essential for collaborative engineering and reproducible software delivery. Git records snapshots of your project over time, while GitHub hosts repositories for review, backup, and submission.

## Learning Objectives
- Exclude runtime databases, build outputs, and secret environment files using .gitignore.
- Group related changes into atomic commits with clear imperative commit messages.
- Inspect repository state with git status and git diff before pushing changes.

## Core Concepts
A clean repository never tracks node_modules, .next build caches, .env secrets, or local SQLite database files containing session tokens. Instead, commit schema definitions, seed scripts, and .env.example templates so any evaluator can clone and run the project reliably.

Review staged diffs carefully before committing to catch accidental debug logs, unused files, or hardcoded credentials.

## Practical Exercise
1. Audit your .gitignore file to verify that *.sqlite and .env* patterns are ignored.
2. Stage a focused feature change, inspect git diff --staged, and write a concise commit message.`,
  },
  {
    title: 'Cybersecurity Awareness',
    description:
      'Recognize common web security threats including credential misuse, XSS, CSRF, and broken access control.',
    category: 'Cybersecurity',
    difficulty: 'Beginner',
    duration_minutes: 30,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-20T09:30:00.000Z',
    content: `## Lesson Overview
Application security begins with everyday engineering habits. Protecting user accounts and organizational data requires defense in depth across authentication, authorization, input handling, and transport boundaries.

## Learning Objectives
- Store user passwords exclusively as salted cryptographic hashes such as scrypt or Argon2.
- Enforce server-side authorization checks rather than relying solely on hidden UI buttons.
- Mitigate Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF) in web applications.

## Core Concepts
Broken Access Control occurs when an application hides an administrative button in the browser but forgets to verify the user role inside the API handler. An attacker can send a direct HTTP request to bypass the UI completely.

Protect session cookies with HttpOnly, SameSite=Lax, and Path=/ attributes so client-side scripts cannot read session tokens and cross-site requests cannot hijack authenticated actions.

## Practical Exercise
1. Test an admin endpoint using a learner session cookie and verify the server responds with 403 Forbidden.
2. Confirm that rendering lesson text with <script> tags escapes the content safely in React.`,
  },
  {
    title: 'Database Normalization',
    description:
      'Eliminate update anomalies and design clean relational schemas using first, second, and third normal forms.',
    category: 'Database Management',
    difficulty: 'Advanced',
    duration_minutes: 40,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-22T15:20:00.000Z',
    content: `## Lesson Overview
Database normalization organizes relational tables to reduce redundancy and preserve data integrity. When schemas are normalized, updates happen in one place and derived totals never drift out of sync.

## Learning Objectives
- Apply First, Second, and Third Normal Form (1NF, 2NF, 3NF) to training domain entities.
- Model many-to-many relationships cleanly with a junction table and composite unique constraints.
- Calculate derived statistics dynamically with SQL aggregates instead of storing stale counters.

## Core Concepts
Consider learners and lessons: one learner can complete many lessons, and one lesson can be completed by many learners. Rather than storing comma-separated lesson IDs inside a user row (violating 1NF), introduce a dedicated lesson_completions table referencing both users(id) and lessons(id).

Adding a UNIQUE(learner_id, lesson_id) constraint guarantees at the storage layer that duplicate completion records cannot exist even under concurrent requests.

## Practical Exercise
1. Trace how ON DELETE CASCADE and ON DELETE RESTRICT behave when removing a lesson or user.
2. Write a SQL aggregate query that computes each learner's completion count against currently published lessons.`,
  },
  {
    title: 'Problem Solving Fundamentals',
    description:
      'Break complex software requirements into testable subproblems, edge cases, and verifiable milestones.',
    category: 'Programming Fundamentals',
    difficulty: 'Beginner',
    duration_minutes: 25,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-25T10:00:00.000Z',
    content: `## Lesson Overview
Strong engineering relies less on memorizing syntax and more on structured decomposition. Breaking a large feature into small, independently verifiable steps prevents rework and surfaces edge cases early.

## Learning Objectives
- Translate high-level user requirements into concrete data models and API contracts.
- Identify boundary conditions such as empty states, zero division, and duplicate submissions.
- Validate assumptions incrementally through small experiments and automated assertions.

## Core Concepts
Before writing code, trace the happy path and the failure modes side by side. For example, when calculating a learner's progress percentage, ask what happens when zero lessons are published: dividing 0 by 0 produces NaN unless guarded explicitly.

Similarly, think through empty catalogue states, whitespace-only form inputs, and page refresh behavior from the very beginning of design.

## Practical Exercise
1. List five edge cases for a lesson publishing workflow, including unpublishing after learners have already completed the lesson.
2. Design a safe progress calculation helper and write unit tests covering 0, partial, and 100% completion.`,
  },
  {
    title: 'Introduction to React',
    description:
      'Build composable user interfaces with React components, props, hooks, and predictable state updates.',
    category: 'Web Development',
    difficulty: 'Intermediate',
    duration_minutes: 35,
    status: LESSON_STATUSES.PUBLISHED,
    published_at: '2026-11-28T13:10:00.000Z',
    content: `## Lesson Overview
React lets developers construct complex web applications from small, reusable UI components. Using declarative rendering, the interface always reflects the current application state without manual DOM manipulation.

## Learning Objectives
- Split pages into focused presentational and interactive client components.
- Manage form inputs, loading indicators, and API errors cleanly with React hooks.
- Combine Next.js App Router server layouts with interactive client views.

## Core Concepts
Keep component state minimal and derive values whenever possible. For example, filtered lesson lists and progress counts can often be computed directly from fetched state rather than stored in duplicate state variables that risk falling out of sync.

Always disable submit buttons while an asynchronous mutation is in flight to prevent accidental duplicate submissions, and reflect server-confirmed results immediately in the UI.

## Practical Exercise
1. Build a reusable StatusBadge component that renders distinct accessible colors for Draft and Published states.
2. Implement debounced or instant client filtering combined with a single Clear Filters action.`,
  },
  {
    title: 'Professional Communication',
    description:
      'Write clear technical documentation, concise status updates, and structured walkthroughs for stakeholders.',
    category: 'Professional Skills',
    difficulty: 'Beginner',
    duration_minutes: 20,
    status: LESSON_STATUSES.DRAFT,
    published_at: null,
    content: `## Lesson Overview
Technical excellence achieves its full impact when paired with clear communication. Engineers regularly explain trade-offs, document APIs, and present completed work to teammates and reviewers.

## Learning Objectives
- Structure technical explanations around problem context, architectural choices, and verification evidence.
- Write concise API documentation with accurate request payloads, responses, and error codes.
- Present system demonstrations clearly during technical evaluations and design reviews.

## Core Concepts
Good documentation respects the reader's time. Start with what the system does, list exact setup commands that have been tested locally, and highlight non-obvious architectural decisions such as why a particular constraint or session design was chosen.

Avoid vague claims; support statements with observable test outcomes and clear diagrams.

## Practical Exercise
1. Draft a one-paragraph architecture summary explaining how data flows from UI forms to SQLite.
2. Prepare three concise answers to common design-tradeoff questions for your next code review.`,
  },
  {
    title: 'Debugging Techniques',
    description:
      'Isolate root causes systematically using reproduction steps, network inspection, and targeted logging.',
    category: 'Programming Fundamentals',
    difficulty: 'Intermediate',
    duration_minutes: 30,
    status: LESSON_STATUSES.DRAFT,
    published_at: null,
    content: `## Lesson Overview
Effective debugging is a disciplined scientific process: observe the failure, form a narrow hypothesis, verify each layer along the execution path, and confirm the fix with a regression test.

## Learning Objectives
- Reproduce defects reliably before modifying application code.
- Inspect browser console logs, HTTP request payloads, and server responses side by side.
- Add regression tests that fail before a fix and pass afterward.

## Core Concepts
When a form submission fails unexpectedly, split the investigation into three checkpoints: first verify the payload sent by the browser, next inspect the API route validation and authorization logic, and finally verify the SQL query and database state.

Avoid guessing across multiple layers at once; isolating which boundary rejected or altered the data cuts troubleshooting time dramatically.

## Practical Exercise
1. Use browser DevTools Network tab to inspect a 400 Bad Request response and match each field error to the UI form.
2. Write an automated test reproducing an edge-case bug before applying the code fix.`,
  },
  {
    title: 'Software Testing Basics',
    description:
      'Verify fullstack applications with unit tests, API integration checks, and end-to-end user journeys.',
    category: 'Programming Fundamentals',
    difficulty: 'Advanced',
    duration_minutes: 45,
    status: LESSON_STATUSES.DRAFT,
    published_at: null,
    content: `## Lesson Overview
Automated testing gives teams confidence to refactor and ship features without breaking existing workflows. A balanced test suite covers pure business rules, HTTP endpoints, database constraints, and browser interactions.

## Learning Objectives
- Write isolated unit tests for input validation and progress calculation logic.
- Test authenticated API endpoints against temporary SQLite databases without mutating demo data.
- Verify persistence across page reloads and server restarts in end-to-end scenarios.

## Core Concepts
Tests should be deterministic and self-contained. When testing database-backed APIs, point the test runner at a dedicated temporary SQLite file so seeded demonstration records stay clean and every test run begins from a known baseline.

Test negative paths just as thoroughly as happy paths: invalid inputs, missing IDs, duplicate requests, and unauthorized role access.

## Practical Exercise
1. Write a test verifying that duplicate completion requests remain idempotent and store only one SQLite row.
2. Verify that closing and reopening the database connection preserves all committed completion timestamps.`,
  },
];

// Completion mappings by learner email -> array of { title, completed_at }
export const DEMO_COMPLETIONS = [
  // Maya Lin: 5 of 9 published (56%)
  { email: 'maya.lin@skillnest.example.test', title: 'Introduction to HTML and CSS', completed_at: '2026-12-01T10:15:00.000Z' },
  { email: 'maya.lin@skillnest.example.test', title: 'JavaScript Fundamentals', completed_at: '2026-12-02T14:20:00.000Z' },
  { email: 'maya.lin@skillnest.example.test', title: 'Understanding REST APIs', completed_at: '2026-12-04T09:40:00.000Z' },
  { email: 'maya.lin@skillnest.example.test', title: 'Introduction to SQLite', completed_at: '2026-12-06T16:10:00.000Z' },
  { email: 'maya.lin@skillnest.example.test', title: 'Git and GitHub Essentials', completed_at: '2026-12-08T11:05:00.000Z' },

  // Devon Brooks: 7 of 9 published (78%)
  { email: 'devon.brooks@skillnest.example.test', title: 'Introduction to HTML and CSS', completed_at: '2026-11-29T08:30:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'JavaScript Fundamentals', completed_at: '2026-11-30T13:45:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'Understanding REST APIs', completed_at: '2026-12-01T17:00:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'Introduction to SQLite', completed_at: '2026-12-03T12:15:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'Cybersecurity Awareness', completed_at: '2026-12-05T15:50:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'Problem Solving Fundamentals', completed_at: '2026-12-07T09:20:00.000Z' },
  { email: 'devon.brooks@skillnest.example.test', title: 'Introduction to React', completed_at: '2026-12-10T18:10:00.000Z' },

  // Priya Nair: 3 of 9 published (33%)
  { email: 'priya.nair@skillnest.example.test', title: 'Introduction to HTML and CSS', completed_at: '2026-12-03T09:10:00.000Z' },
  { email: 'priya.nair@skillnest.example.test', title: 'Cybersecurity Awareness', completed_at: '2026-12-06T11:30:00.000Z' },
  { email: 'priya.nair@skillnest.example.test', title: 'Problem Solving Fundamentals', completed_at: '2026-12-09T14:45:00.000Z' },

  // Lucas Silva: 9 of 9 published (100%)
  { email: 'lucas.silva@skillnest.example.test', title: 'Introduction to HTML and CSS', completed_at: '2026-11-26T10:00:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'JavaScript Fundamentals', completed_at: '2026-11-27T11:20:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Understanding REST APIs', completed_at: '2026-11-28T15:10:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Introduction to SQLite', completed_at: '2026-11-29T16:40:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Git and GitHub Essentials', completed_at: '2026-12-01T09:05:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Cybersecurity Awareness', completed_at: '2026-12-02T12:30:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Database Normalization', completed_at: '2026-12-04T17:15:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Problem Solving Fundamentals', completed_at: '2026-12-05T14:00:00.000Z' },
  { email: 'lucas.silva@skillnest.example.test', title: 'Introduction to React', completed_at: '2026-12-11T10:30:00.000Z' },
];

/**
 * Idempotently seeds synthetic demonstration records into the SQLite database.
 * Existing records with the same email, lesson title, or completion pair are preserved.
 */
export function seedDatabase(db) {
  return runTransaction(db, () => {
    const findUserByEmail = db.prepare('SELECT id FROM users WHERE email = ?');
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `);

    const userIdByEmail = new Map();
    let usersInserted = 0;

    for (const user of DEMO_USERS) {
      const existing = findUserByEmail.get(user.email);
      if (existing) {
        userIdByEmail.set(user.email, existing.id);
      } else {
        const result = insertUser.run(
          user.name,
          user.email,
          hashPassword(user.password),
          user.role
        );
        userIdByEmail.set(user.email, Number(result.lastInsertRowid));
        usersInserted += 1;
      }
    }

    const adminId = userIdByEmail.get('admin@skillnest.example.test');
    const findLessonByTitle = db.prepare('SELECT id FROM lessons WHERE lower(title) = lower(?)');
    const insertLesson = db.prepare(`
      INSERT INTO lessons (
        title,
        description,
        content,
        category,
        difficulty,
        duration_minutes,
        status,
        created_by,
        published_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const lessonIdByTitle = new Map();
    let lessonsInserted = 0;

    for (const lesson of DEMO_LESSONS) {
      const existing = findLessonByTitle.get(lesson.title);
      if (existing) {
        lessonIdByTitle.set(lesson.title, existing.id);
      } else {
        const result = insertLesson.run(
          lesson.title,
          lesson.description,
          lesson.content,
          lesson.category,
          lesson.difficulty,
          lesson.duration_minutes,
          lesson.status,
          adminId,
          lesson.published_at
        );
        lessonIdByTitle.set(lesson.title, Number(result.lastInsertRowid));
        lessonsInserted += 1;
      }
    }

    const insertCompletion = db.prepare(`
      INSERT OR IGNORE INTO lesson_completions (learner_id, lesson_id, completed_at)
      VALUES (?, ?, ?)
    `);

    let completionsInserted = 0;
    for (const item of DEMO_COMPLETIONS) {
      const learnerId = userIdByEmail.get(item.email);
      const lessonId = lessonIdByTitle.get(item.title);
      if (learnerId && lessonId) {
        const res = insertCompletion.run(learnerId, lessonId, item.completed_at);
        if (res.changes > 0) {
          completionsInserted += 1;
        }
      }
    }

    return {
      usersInserted,
      lessonsInserted,
      completionsInserted,
    };
  });
}
