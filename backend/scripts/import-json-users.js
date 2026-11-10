import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool, initDb, closePool } from '../db/postgres.js';
import { createUserRepository } from '../modules/auth/auth.repository.js';
import { normalizeEmail } from '../modules/auth/auth.validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_DB = path.resolve(__dirname, '../data/pot_db.json');

async function main() {
  if (!fs.existsSync(JSON_DB)) {
    throw new Error(`JSON database not found: ${JSON_DB}`);
  }

  const data = JSON.parse(fs.readFileSync(JSON_DB, 'utf8'));
  const users = createUserRepository(getPool());
  const list = Array.isArray(data.users) ? data.users : [];

  await initDb();

  let imported = 0;
  let skipped = 0;
  for (const user of list) {
    const record = {
      id: user.id,
      email: normalizeEmail(user.email),
      passwordHash: user.passwordHash,
      name: user.name,
      initials: user.initials || 'ST',
      role: user.role === 'instructor' ? 'instructor' : 'student',
      studentId: user.studentId ?? null,
      major: user.major ?? null,
      department: user.department ?? null,
      title: user.title ?? null,
      avatar: user.avatar ?? null,
      integrityScore: user.integrityScore ?? 100,
      enrolledCourses: user.enrolledCourses || [],
      teachingCourses: user.teachingCourses || [],
      createdAt: user.createdAt || new Date().toISOString(),
    };

    if (!record.id || !record.email || !record.passwordHash || !record.name) {
      console.warn(`[import] skipping malformed user: ${user.email || user.id || 'unknown'}`);
      skipped += 1;
      continue;
    }

    const result = await users.importUser(record);
    if (result) {
      imported += 1;
      console.log(`[import] added ${record.email} (${record.role})`);
    } else {
      skipped += 1;
      console.log(`[import] skipped existing ${record.email}`);
    }
  }

  console.log(`[import] done — imported ${imported}, skipped ${skipped}`);
}

main()
  .catch((err) => {
    console.error('[import] failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
