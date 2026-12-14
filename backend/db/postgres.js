import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pool = null;

export function getPool() {
  if (!pool) {
    if (!config.databaseUrl) {
      throw new Error('DATABASE_URL is not set — configure PostgreSQL before starting the backend');
    }
    pool = new Pool({ connectionString: config.databaseUrl, max: 10 });
    pool.on('error', (err) => {
      console.error('[postgres] unexpected idle client error:', err.message);
    });
  }
  return pool;
}

export function query(text, params) {
  return getPool().query(text, params);
}

export async function initDb() {
  const sqlDir = path.join(__dirname, 'sql');
  const files = fs
    .readdirSync(sqlDir)
    .filter((file) => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  for (const file of files) {
    const schema = fs.readFileSync(path.join(sqlDir, file), 'utf8');
    await getPool().query(schema);
  }
}

export async function closePool() {
  if (pool) {
    const current = pool;
    pool = null;
    await current.end();
  }
}
