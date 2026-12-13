import { closeDb, getDatabasePath, getDb } from '../src/lib/db.js';
import { seedDatabase } from '../src/lib/seed-data.js';

const dbPath = getDatabasePath();
const db = getDb();
const summary = seedDatabase(db);
closeDb();

console.log(`[SkillNest] Seeded SQLite database at: ${dbPath}`);
console.log(
  `[SkillNest] Inserted -> users: ${summary.usersInserted}, lessons: ${summary.lessonsInserted}, completions: ${summary.completionsInserted}`
);
