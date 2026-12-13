import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initializeSchema } from './schema.js';
import { seedDatabase } from './seed-data.js';

const globalForDb = globalThis;

export function getDatabasePath() {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(process.cwd(), configured);
  }

  const railwayMount = process.env.RAILWAY_VOLUME_MOUNT_PATH?.trim();
  if (railwayMount) {
    return path.join(railwayMount, 'skillnest.sqlite');
  }

  return path.resolve(process.cwd(), 'data', 'skillnest.sqlite');
}

/**
 * Seeds synthetic demonstration data only when the users table is completely empty.
 * Existing users, lessons, and completion records are never reset or overwritten.
 */
export function seedIfEmpty(db) {
  if (process.env.DISABLE_AUTO_SEED === 'true') {
    return { seeded: false, reason: 'disabled' };
  }

  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (row && row.count > 0) {
    return { seeded: false, reason: 'existing_data' };
  }

  const summary = seedDatabase(db);
  return { seeded: true, summary };
}

/**
 * Returns a singleton node:sqlite DatabaseSync connection for the active DATABASE_PATH.
 * Safely initializes schema and conditionally seeds only an empty database.
 */
export function getDb({ skipAutoSeed = false } = {}) {
  const dbPath = getDatabasePath();

  if (globalForDb.__skillnestDb && globalForDb.__skillnestDbPath === dbPath) {
    return globalForDb.__skillnestDb;
  }

  if (globalForDb.__skillnestDb) {
    try {
      globalForDb.__skillnestDb.close();
    } catch {
      // Ignore close error when switching paths in test runs
    }
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  initializeSchema(db);
  if (!skipAutoSeed) {
    seedIfEmpty(db);
  }

  globalForDb.__skillnestDb = db;
  globalForDb.__skillnestDbPath = dbPath;
  return db;
}

/**
 * Executes a callback inside an immediate SQLite transaction.
 */
export function runTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if transaction was already aborted
    }
    throw error;
  }
}

/**
 * Checkpoints WAL frames into the main SQLite file and closes the connection cleanly.
 */
export function closeDb() {
  if (globalForDb.__skillnestDb) {
    try {
      try {
        globalForDb.__skillnestDb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {
        // Ignore checkpoint error if DB is read-only or already closing
      }
      globalForDb.__skillnestDb.close();
    } finally {
      globalForDb.__skillnestDb = null;
      globalForDb.__skillnestDbPath = null;
    }
  }
}
