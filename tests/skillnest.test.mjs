import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { after, before, describe, it } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { initializeSchema } from '../src/lib/schema.js';
import { seedDatabase } from '../src/lib/seed-data.js';
import {
  calculateProgressPercentage,
  parsePositiveIntId,
  validateLessonInput,
  validateLoginInput,
} from '../src/lib/validation.js';
import { hashPassword, verifyPassword } from '../src/lib/security.js';

const TMP_DIR = path.resolve(process.cwd(), 'tests', '.tmp');
const TEST_DB_PATH = path.join(TMP_DIR, `skillnest-e2e-${Date.now()}.sqlite`);
const EMPTY_DB_PATH = path.join(TMP_DIR, `skillnest-empty-${Date.now()}.sqlite`);
const TEST_PORT = 3199;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

function extractCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

async function apiRequest(pathname, { method = 'GET', body, cookie = '' } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (cookie) {
    headers.Cookie = cookie;
  }
  const response = await fetch(`${BASE_URL}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  let json = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }
  return { response, json };
}

function startServer(dbPath, port = TEST_PORT) {
  return new Promise((resolve, reject) => {
    const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
    const child = spawn(
      process.execPath,
      ['--experimental-sqlite', nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_PATH: dbPath,
          APP_ORIGIN: `http://127.0.0.1:${port}`,
          NODE_ENV: 'production',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill();
        reject(new Error('Timed out waiting for Next.js test server to start.'));
      }
    }, 25000);

    const checkReady = async () => {
      while (!settled) {
        try {
          const res = await fetch(`http://127.0.0.1:${port}/login`, { redirect: 'manual' });
          if (res.status >= 200 && res.status < 500) {
            settled = true;
            clearTimeout(timeout);
            resolve(child);
            return;
          }
        } catch {
          // Wait and retry
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    };

    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(new Error(`Test server exited early with code ${code}`));
      }
    });

    checkReady();
  });
}

async function stopServer(child) {
  if (!child || child.killed) return;
  await new Promise((resolve) => {
    child.once('exit', () => resolve());
    child.kill();
    setTimeout(resolve, 3000);
  });
}

describe('Unit Tests: Validation, Security, and Progress Math', () => {
  it('T04: Rejects empty, whitespace-only, out-of-range, and invalid enum lesson fields', () => {
    const invalid = validateLessonInput({
      title: '   ',
      description: 'Short',
      content: 'Too brief',
      category: 'Unknown Category',
      difficulty: 'Expert',
      duration_minutes: 0,
    });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.title);
    assert.ok(invalid.errors.description);
    assert.ok(invalid.errors.content);
    assert.ok(invalid.errors.category);
    assert.ok(invalid.errors.difficulty);
    assert.ok(invalid.errors.duration_minutes);

    const floatDuration = validateLessonInput({
      title: 'Valid Lesson Title',
      description: 'This is a valid short description for a lesson.',
      content: 'This lesson content easily clears twenty characters.',
      category: 'Web Development',
      difficulty: 'Beginner',
      duration_minutes: 15.5,
    });
    assert.equal(floatDuration.valid, false);
    assert.ok(floatDuration.errors.duration_minutes);

    const valid = validateLessonInput({
      title: '  Clean Code Principles  ',
      description: 'Learn practical techniques for writing readable software.',
      content: '## Overview\nWrite modular, well-tested functions with clear names.',
      category: 'Programming Fundamentals',
      difficulty: 'Intermediate',
      duration_minutes: '30',
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.data.title, 'Clean Code Principles');
    assert.equal(valid.data.duration_minutes, 30);
    assert.equal(valid.data.status, 'Draft');
  });

  it('Validates login credentials, IDs, password hashing, and zero-safe progress', () => {
    assert.equal(validateLoginInput({ email: 'bad-email', password: '   ' }).valid, false);
    assert.equal(
      validateLoginInput({ email: 'ADMIN@skillnest.example.test', password: 'Secret' }).data.email,
      'admin@skillnest.example.test'
    );

    assert.equal(parsePositiveIntId('42'), 42);
    assert.equal(parsePositiveIntId('0'), null);
    assert.equal(parsePositiveIntId('-3'), null);
    assert.equal(parsePositiveIntId('12abc'), null);

    const hash = hashPassword('DemoPass!2026');
    assert.equal(verifyPassword('DemoPass!2026', hash), true);
    assert.equal(verifyPassword('WrongPass', hash), false);

    assert.equal(calculateProgressPercentage(0, 0), 0);
    assert.equal(calculateProgressPercentage(5, 9), 56);
    assert.equal(calculateProgressPercentage(9, 9), 100);
  });
});

describe('Database Setup & Idempotent Seeding (T28)', () => {
  it('T28: Initializes schema and seeds synthetic data idempotently', () => {
    fs.mkdirSync(TMP_DIR, { recursive: true });
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);

    const db = new DatabaseSync(TEST_DB_PATH);
    initializeSchema(db);
    const first = seedDatabase(db);
    assert.equal(first.usersInserted, 6);
    assert.equal(first.lessonsInserted, 12);
    assert.equal(first.completionsInserted, 24);

    // Running seed a second time inserts 0 duplicate records
    const second = seedDatabase(db);
    assert.equal(second.usersInserted, 0);
    assert.equal(second.lessonsInserted, 0);
    assert.equal(second.completionsInserted, 0);

    const publishedCount = db
      .prepare("SELECT COUNT(*) AS count FROM lessons WHERE status = 'Published'")
      .get().count;
    const draftCount = db
      .prepare("SELECT COUNT(*) AS count FROM lessons WHERE status = 'Draft'")
      .get().count;
    assert.equal(publishedCount, 9);
    assert.equal(draftCount, 3);
    db.close();
  });
});

describe('Fullstack E2E API & Persistence Verification (T01-T25)', () => {
  let serverProcess = null;
  let adminCookie = '';
  let mayaCookie = '';
  let noraCookie = '';
  let createdLessonId = null;

  before(async () => {
    serverProcess = await startServer(TEST_DB_PATH, TEST_PORT);
  });

  after(async () => {
    await stopServer(serverProcess);
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  });

  it('T17: Rejects unauthenticated API requests with 401', async () => {
    const me = await apiRequest('/api/auth/me');
    assert.equal(me.response.status, 401);

    const adminDash = await apiRequest('/api/admin/dashboard');
    assert.equal(adminDash.response.status, 401);

    const learnerDash = await apiRequest('/api/learner/dashboard');
    assert.equal(learnerDash.response.status, 401);
  });

  it('T02: Rejects invalid login credentials with 401', async () => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@skillnest.example.test', password: 'WrongPassword!' },
    });
    assert.equal(res.response.status, 401);
    assert.equal(extractCookie(res.response), '');
  });

  it('T01: Authenticates administrator with valid credentials and sets HttpOnly session cookie', async () => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@skillnest.example.test', password: 'AdminDemo!2026' },
    });
    assert.equal(res.response.status, 200);
    assert.equal(res.json.user.role, 'admin');
    const setCookie = res.response.headers.get('set-cookie') || '';
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    adminCookie = extractCookie(res.response);
    assert.ok(adminCookie.startsWith('skillnest_session='));
  });

  it('T05: Rejects invalid lesson payloads on the backend API with 400', async () => {
    const res = await apiRequest('/api/admin/lessons', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        title: '  ',
        description: 'short',
        content: 'short',
        category: 'Invalid',
        difficulty: 'Invalid',
        duration_minutes: 0,
      },
    });
    assert.equal(res.response.status, 400);
    assert.ok(res.json.fieldErrors.title);
    assert.ok(res.json.fieldErrors.duration_minutes);
  });

  it('T03 & T06: Admin creates a draft lesson and learners cannot see or access it', async () => {
    const createRes = await apiRequest('/api/admin/lessons', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        title: 'API Security Testing Workshop',
        description: 'Practice validating inputs, checking role boundaries, and verifying status codes.',
        content:
          '## Overview\nSecurity testing confirms that backend routes validate every payload and enforce strict role checks.',
        category: 'Cybersecurity',
        difficulty: 'Intermediate',
        duration_minutes: 35,
      },
    });
    assert.equal(createRes.response.status, 201);
    assert.equal(createRes.json.lesson.status, 'Draft');
    createdLessonId = createRes.json.lesson.id;

    // Sign in as Maya Lin (learner)
    const loginMaya = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'maya.lin@skillnest.example.test', password: 'LearnerDemo!2026' },
    });
    assert.equal(loginMaya.response.status, 200);
    mayaCookie = extractCookie(loginMaya.response);

    const catalogue = await apiRequest('/api/learner/lessons', { cookie: mayaCookie });
    assert.equal(catalogue.response.status, 200);
    assert.equal(
      catalogue.json.lessons.some((l) => l.id === createdLessonId),
      false
    );

    const directDraft = await apiRequest(`/api/learner/lessons/${createdLessonId}`, {
      cookie: mayaCookie,
    });
    assert.equal(directDraft.response.status, 404);
  });

  it('T16 & T18: Learner cannot access administrator APIs or other learners progress', async () => {
    const adminDash = await apiRequest('/api/admin/dashboard', { cookie: mayaCookie });
    assert.equal(adminDash.response.status, 403);

    const adminCreate = await apiRequest('/api/admin/lessons', {
      method: 'POST',
      cookie: mayaCookie,
      body: { title: 'Unauthorized' },
    });
    assert.equal(adminCreate.response.status, 403);

    const otherLearnerProgress = await apiRequest('/api/admin/learners/3/progress', {
      cookie: mayaCookie,
    });
    assert.equal(otherLearnerProgress.response.status, 403);
  });

  it('T07, T08, T09: Admin publishes lesson and learner can view it in catalogue & detail', async () => {
    const pubRes = await apiRequest(`/api/admin/lessons/${createdLessonId}/publish`, {
      method: 'PATCH',
      cookie: adminCookie,
    });
    assert.equal(pubRes.response.status, 200);
    assert.equal(pubRes.json.lesson.status, 'Published');

    const catalogue = await apiRequest('/api/learner/lessons', { cookie: mayaCookie });
    assert.equal(
      catalogue.json.lessons.some((l) => l.id === createdLessonId),
      true
    );

    const detail = await apiRequest(`/api/learner/lessons/${createdLessonId}`, {
      cookie: mayaCookie,
    });
    assert.equal(detail.response.status, 200);
    assert.equal(detail.json.lesson.title, 'API Security Testing Workshop');
    assert.equal(detail.json.lesson.is_completed, false);
  });

  it('T10, T11, T12, T15: Learner marks lesson completed, SQLite stores it, duplicate is idempotent', async () => {
    const complete1 = await apiRequest(`/api/learner/lessons/${createdLessonId}/complete`, {
      method: 'POST',
      cookie: mayaCookie,
    });
    assert.equal(complete1.response.status, 201);
    assert.equal(complete1.json.alreadyCompleted, false);

    // Repeat request must be idempotent (T15)
    const complete2 = await apiRequest(`/api/learner/lessons/${createdLessonId}/complete`, {
      method: 'POST',
      cookie: mayaCookie,
    });
    assert.equal(complete2.response.status, 200);
    assert.equal(complete2.json.alreadyCompleted, true);

    // Verify SQLite has exactly one completion row for Maya + createdLessonId
    const db = new DatabaseSync(TEST_DB_PATH);
    const mayaUser = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get('maya.lin@skillnest.example.test');
    const rows = db
      .prepare('SELECT COUNT(*) AS count FROM lesson_completions WHERE learner_id = ? AND lesson_id = ?')
      .get(mayaUser.id, createdLessonId);
    assert.equal(rows.count, 1);
    db.close();

    // Refresh check (T12)
    const detailAfter = await apiRequest(`/api/learner/lessons/${createdLessonId}`, {
      cookie: mayaCookie,
    });
    assert.equal(detailAfter.json.lesson.is_completed, true);
  });

  it('T13: Completion survives logout and re-login', async () => {
    const logoutRes = await apiRequest('/api/auth/logout', {
      method: 'POST',
      cookie: mayaCookie,
    });
    assert.equal(logoutRes.response.status, 200);

    const afterLogout = await apiRequest('/api/auth/me', { cookie: mayaCookie });
    assert.equal(afterLogout.response.status, 401);

    const loginAgain = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'maya.lin@skillnest.example.test', password: 'LearnerDemo!2026' },
    });
    assert.equal(loginAgain.response.status, 200);
    mayaCookie = extractCookie(loginAgain.response);

    const progress = await apiRequest('/api/learner/progress', { cookie: mayaCookie });
    assert.equal(progress.response.status, 200);
    assert.equal(
      progress.json.completedHistory.some((item) => item.lesson_id === createdLessonId),
      true
    );
  });

  it('T14: Completion survives full Next.js application restart', async () => {
    await stopServer(serverProcess);
    serverProcess = await startServer(TEST_DB_PATH, TEST_PORT);

    // Existing session cookie stored in SQLite sessions table also survives restart!
    const detail = await apiRequest(`/api/learner/lessons/${createdLessonId}`, {
      cookie: mayaCookie,
    });
    assert.equal(detail.response.status, 200);
    assert.equal(detail.json.lesson.is_completed, true);
  });

  it('T19, T22, T23, T24, T25: Admin views updated progress, edits, unpublishes, deletes, and dashboard matches DB', async () => {
    // Re-verify admin view of Maya's progress (T19)
    const db = new DatabaseSync(TEST_DB_PATH);
    const mayaId = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get('maya.lin@skillnest.example.test').id;
    db.close();

    const mayaDetail = await apiRequest(`/api/admin/learners/${mayaId}/progress`, {
      cookie: adminCookie,
    });
    assert.equal(mayaDetail.response.status, 200);
    assert.equal(
      mayaDetail.json.completedLessons.some((c) => c.lesson_id === createdLessonId),
      true
    );

    // Edit lesson (T22)
    const editRes = await apiRequest(`/api/admin/lessons/${createdLessonId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: {
        title: 'API Security Testing Workshop (Updated)',
        duration_minutes: 45,
      },
    });
    assert.equal(editRes.response.status, 200);
    assert.equal(editRes.json.lesson.title, 'API Security Testing Workshop (Updated)');
    assert.equal(editRes.json.lesson.duration_minutes, 45);

    // Unpublish lesson (T23): becomes 404 to learners while completion row remains
    const unpubRes = await apiRequest(`/api/admin/lessons/${createdLessonId}/unpublish`, {
      method: 'PATCH',
      cookie: adminCookie,
    });
    assert.equal(unpubRes.response.status, 200);
    assert.equal(unpubRes.json.lesson.status, 'Draft');

    const learnerCheck = await apiRequest(`/api/learner/lessons/${createdLessonId}`, {
      cookie: mayaCookie,
    });
    assert.equal(learnerCheck.response.status, 404);

    // Delete lesson (T24): cascades completion rows
    const delRes = await apiRequest(`/api/admin/lessons/${createdLessonId}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(delRes.response.status, 200);
    assert.equal(delRes.json.deleted.removedCompletionCount, 1);

    // T25: Admin dashboard matches exact DB totals
    const dashRes = await apiRequest('/api/admin/dashboard', { cookie: adminCookie });
    assert.equal(dashRes.response.status, 200);
    assert.equal(dashRes.json.metrics.totalLessons, 12);
    assert.equal(dashRes.json.metrics.publishedLessons, 9);
    assert.equal(dashRes.json.metrics.draftLessons, 3);
    assert.equal(dashRes.json.metrics.totalLearners, 5);
    assert.equal(dashRes.json.metrics.totalCompletions, 24);
  });

  it('T21: Search with no matching results returns an empty array cleanly', async () => {
    const emptySearch = await apiRequest('/api/learner/lessons?search=zzz_no_match_xyz', {
      cookie: mayaCookie,
    });
    assert.equal(emptySearch.response.status, 200);
    assert.deepEqual(emptySearch.json.lessons, []);
  });

  it('T20: Empty training catalogue returns zero metrics without division-by-zero errors', async () => {
    // Switch to isolated empty DB with only 1 learner and 0 lessons
    if (fs.existsSync(EMPTY_DB_PATH)) fs.unlinkSync(EMPTY_DB_PATH);
    const emptyDb = new DatabaseSync(EMPTY_DB_PATH);
    initializeSchema(emptyDb);
    emptyDb
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('Nora Patel', 'nora.patel@skillnest.example.test', hashPassword('LearnerDemo!2026'), 'learner');
    emptyDb.close();

    await stopServer(serverProcess);
    serverProcess = await startServer(EMPTY_DB_PATH, TEST_PORT);

    const loginNora = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'nora.patel@skillnest.example.test', password: 'LearnerDemo!2026' },
    });
    assert.equal(loginNora.response.status, 200);
    noraCookie = extractCookie(loginNora.response);

    const dash = await apiRequest('/api/learner/dashboard', { cookie: noraCookie });
    assert.equal(dash.response.status, 200);
    assert.equal(dash.json.summary.totalAvailableLessons, 0);
    assert.equal(dash.json.summary.progressPercentage, 0);
    assert.deepEqual(dash.json.catalogue, []);
  });
});

describe('Railway Production Readiness: Runtime Init, Healthcheck & Proxy Auth', () => {
  const PROD_DB_PATH = path.join(TMP_DIR, `skillnest-railway-${Date.now()}.sqlite`);
  const PROD_PORT = 3201;
  const PROD_URL = `http://127.0.0.1:${PROD_PORT}`;
  let prodServer = null;

  function startProductionLauncher() {
    return new Promise((resolve, reject) => {
      const startScript = path.resolve(process.cwd(), 'scripts', 'start-server.mjs');
      const child = spawn(
        process.execPath,
        ['--max-old-space-size=384', '--experimental-sqlite', startScript],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            DATABASE_PATH: PROD_DB_PATH,
            PORT: String(PROD_PORT),
            HOST: '0.0.0.0',
            NODE_ENV: 'production',
            APP_ORIGIN: '',
          },
          stdio: ['ignore', 'pipe', 'pipe'],
        }
      );

      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          child.kill();
          reject(new Error('Timed out waiting for scripts/start-server.mjs'));
        }
      }, 25000);

      const poll = async () => {
        while (!settled) {
          try {
            const res = await fetch(`${PROD_URL}/api/health`);
            if (res.status === 200) {
              settled = true;
              clearTimeout(timeout);
              resolve(child);
              return;
            }
          } catch {
            // retry
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      };

      child.on('exit', (code) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          reject(new Error(`Production launcher exited early with code ${code}`));
        }
      });

      poll();
    });
  }

  before(async () => {
    fs.mkdirSync(TMP_DIR, { recursive: true });
    if (fs.existsSync(PROD_DB_PATH)) fs.unlinkSync(PROD_DB_PATH);
    prodServer = await startProductionLauncher();
  });

  after(async () => {
    await stopServer(prodServer);
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  });

  it('Initializes fresh DB automatically on boot, exposes /api/health, and preserves custom changes on restart', async () => {
    const healthRes = await fetch(`${PROD_URL}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.deepEqual(healthJson, { status: 'ok', database: 'ready' });

    // Login over simulated Railway HTTPS reverse proxy headers without hardcoded localhost
    const loginRes = await fetch(`${PROD_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'skillnest-demo.up.railway.app',
        Origin: 'https://skillnest-demo.up.railway.app',
      },
      body: JSON.stringify({
        email: 'admin@skillnest.example.test',
        password: 'AdminDemo!2026',
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    assert.ok(setCookie.toLowerCase().includes('secure'));
    const adminCookie = extractCookie(loginRes);

    // Create a custom lesson, then restart server to confirm auto-seed does NOT overwrite/reset it
    const createRes = await fetch(`${PROD_URL}/api/admin/lessons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
        Origin: 'https://skillnest-demo.up.railway.app',
        'x-forwarded-host': 'skillnest-demo.up.railway.app',
      },
      body: JSON.stringify({
        title: 'Railway Persistence Check Lesson',
        description: 'Verify existing records survive container restarts without re-seed reset.',
        content: '## Persistence Check\nRecords created by administrators stay intact across deployments.',
        category: 'Web Development',
        difficulty: 'Beginner',
        duration_minutes: 15,
        status: 'Published',
      }),
    });
    assert.equal(createRes.status, 201);

    await stopServer(prodServer);
    prodServer = await startProductionLauncher();

    const dashRes = await fetch(`${PROD_URL}/api/admin/dashboard`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(dashRes.status, 200);
    const dashJson = await dashRes.json();
    assert.equal(dashJson.metrics.totalLessons, 13);
    assert.equal(dashJson.metrics.publishedLessons, 10);
  });
});
