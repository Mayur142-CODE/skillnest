import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getDb, runTransaction } from './db.js';
import { USER_ROLES } from './constants.js';
import {
  generateSessionToken,
  hashSessionToken,
  verifyPassword,
  verifyRequestOrigin,
} from './security.js';

export function getSessionCookieName() {
  return process.env.SESSION_COOKIE_NAME || 'skillnest_session';
}

export function getSessionTtlMs() {
  const hours = Number.parseInt(process.env.SESSION_TTL_HOURS || '24', 10);
  const safeHours = Number.isInteger(hours) && hours > 0 ? hours : 24;
  return safeHours * 60 * 60 * 1000;
}

/**
 * Authenticates a user by email and plaintext password against SQLite.
 * Returns a safe user object or null if invalid.
 */
export function authenticateUser(email, password) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = ?`
    )
    .get(email);

  if (!row) {
    return null;
  }

  const ok = verifyPassword(password, row.password_hash);
  if (!ok) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
  };
}

/**
 * Creates a persistent database-backed session and returns the raw cookie token and expiry.
 */
export function createSession(userId) {
  const db = getDb();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + getSessionTtlMs()).toISOString();

  runTransaction(db, () => {
    db.prepare(`DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?`).run(
      userId,
      now.toISOString()
    );
    db.prepare(
      `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(tokenHash, userId, expiresAt, now.toISOString(), now.toISOString());
  });
  return { token, expiresAt };
}

/**
 * Resolves a session from a raw cookie token string.
 * Deletes and rejects expired sessions automatically.
 */
export function getSessionByToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.expires_at,
         s.last_seen_at,
         u.id AS user_id,
         u.name,
         u.email,
         u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row) {
    return null;
  }

  const nowMs = Date.now();
  const expiresMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }

  const lastSeenMs = Date.parse(row.last_seen_at);
  if (!Number.isFinite(lastSeenMs) || nowMs - lastSeenMs > 60_000) {
    db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(
      new Date(nowMs).toISOString(),
      row.session_id
    );
  }

  return {
    sessionId: row.session_id,
    expiresAt: row.expires_at,
    user: {
      id: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
    },
  };
}

/**
 * Reads the current authenticated session from Next.js request cookies.
 */
export async function getCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  return getSessionByToken(token);
}

/**
 * Deletes a persisted session when a user logs out.
 */
export function deleteSessionByToken(token) {
  if (!token || typeof token !== 'string') {
    return;
  }
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

/**
 * Determines secure cookie flags appropriate for local HTTP vs HTTPS deployment.
 */
export function getSessionCookieOptions(request, expiresAt) {
  const rawProto = request?.headers?.get('x-forwarded-proto') || '';
  const forwardedProto = rawProto.split(',')[0].trim().toLowerCase();
  const appOrigin = process.env.APP_ORIGIN || '';
  const isHttps =
    forwardedProto === 'https' ||
    appOrigin.startsWith('https://') ||
    process.env.COOKIE_SECURE === 'true';

  return {
    name: getSessionCookieName(),
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isHttps,
    expires: new Date(expiresAt),
  };
}

/**
 * Enforces CSRF Origin check on state-changing API requests.
 */
export function checkCsrf(request) {
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json(
      { error: 'Cross-origin state-changing request rejected.' },
      { status: 403 }
    );
  }
  return null;
}

/**
 * Centralized API authentication and role authorization guard.
 */
export async function requireApiAuth({ allowedRoles = null } = {}) {
  const session = await getCurrentSession();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Please sign in to continue.' },
        { status: 401 }
      ),
    };
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(session.user.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden: you do not have permission to access this resource.' },
        { status: 403 }
      ),
    };
  }

  return { session, errorResponse: null };
}

export async function requireAdminApi() {
  return requireApiAuth({ allowedRoles: [USER_ROLES.ADMIN] });
}

export async function requireLearnerApi() {
  return requireApiAuth({ allowedRoles: [USER_ROLES.LEARNER] });
}
