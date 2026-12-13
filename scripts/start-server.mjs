import { createRequire } from 'node:module';
import { closeDb, getDatabasePath, getDb } from '../src/lib/db.js';

const require = createRequire(import.meta.url);
const { nextStart } = require('next/dist/cli/next-start');

const hostname = process.env.HOST || '0.0.0.0';
const parsedPort = Number.parseInt(process.env.PORT || '3000', 10);
const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;

// Ensure SQLite schema and initial demo seed are ready before serving requests.
const dbPath = getDatabasePath();
getDb();
console.log(`[SkillNest] SQLite database ready at ${dbPath}`);
console.log(`[SkillNest] Starting Next.js server on ${hostname}:${port}`);

const handleShutdown = (signal) => {
  console.log(`[SkillNest] Received ${signal}; checkpointing SQLite and shutting down.`);
  closeDb();
  process.exit(0);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

await nextStart({ hostname, port }, process.cwd());
