import crypto from 'node:crypto';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 64 };

/**
 * Hashes a plaintext password using scrypt with a 16-byte random salt.
 */
export function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
  });
  return `scrypt$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${salt}$${derived.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash in constant time.
 */
export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const n = Number.parseInt(parts[1], 10);
  const r = Number.parseInt(parts[2], 10);
  const p = Number.parseInt(parts[3], 10);
  const salt = parts[4];
  const expectedHex = parts[5];

  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p) || !salt || !expectedHex) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = crypto.scryptSync(password, salt, expectedBuf.length, { N: n, r, p });
    if (actualBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Generates a 256-bit cryptographically random session token.
 */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Computes the SHA-256 digest of a raw session token for database storage.
 */
export function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Validates Origin / Sec-Fetch-Site headers on state-changing requests
 * to defend against Cross-Site Request Forgery (CSRF).
 */
export function verifyRequestOrigin(request) {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('origin');
  if (!origin) {
    // Non-browser API clients (e.g., automated tests or curl) omit Origin.
    // Browsers always include Origin on state-changing fetch/form requests.
    return true;
  }

  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const host = rawHost ? rawHost.split(',')[0].trim() : '';
  const allowedOrigins = new Set();

  if (process.env.APP_ORIGIN) {
    allowedOrigins.add(process.env.APP_ORIGIN.replace(/\/+$/, ''));
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    allowedOrigins.add(`https://${process.env.RAILWAY_PUBLIC_DOMAIN.trim()}`);
  }
  if (host) {
    allowedOrigins.add(`http://${host}`);
    allowedOrigins.add(`https://${host}`);
  }

  return allowedOrigins.has(origin.replace(/\/+$/, ''));
}
