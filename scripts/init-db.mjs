import { closeDb, getDatabasePath, getDb } from '../src/lib/db.js';

const dbPath = getDatabasePath();
getDb();
closeDb();

console.log(`[SkillNest] SQLite database initialized at: ${dbPath}`);
