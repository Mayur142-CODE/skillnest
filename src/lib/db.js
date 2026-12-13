import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initializeSchema } from './schema.js';

const globalForDb = globalThis;

export function getDatabasePath() {
  const configured = process.env.DATABASE_PATH || './data/skillnest.sqlite';
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

/**
 * Returns a singleton node:sqlite DatabaseSync connection for the active DATABASE_PATH.
 * Automatically creates the directory and schema if they do not exist yet.
 */
export function getDb() {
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
 * Closes the cached database connection (used during clean shutdown or test teardown).
 */
export function closeDb() {
  if (globalForDb.__skillnestDb) {
    try {
      globalForDb.__skillnestDb.close();
    } finally {
      globalForDb.__skillnestDb = null;
      globalForDb.__skillnestDbPath = null;
    }
  }
}
