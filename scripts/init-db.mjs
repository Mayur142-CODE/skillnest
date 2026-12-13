import { closeDb, getDatabasePath, getDb } from '../src/lib/db.js';

const dbPath = getDatabasePath();
getDb({ skipAutoSeed: true });
closeDb();

console.log(`[SkillNest] SQLite database schema initialized at: ${dbPath}`);
