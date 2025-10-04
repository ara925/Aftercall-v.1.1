import 'dotenv/config';
import { readdir, readFile, stat } from 'fs/promises';
import path from 'path';
import process from 'process';
import { fileURLToPath } from 'url';
import { Client } from 'pg';

// Disable SSL certificate verification for Supabase connections
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const conn = process.env.PG_CONNECTION_STRING;
  if (!conn) {
    console.error('Error: PG_CONNECTION_STRING environment variable is not set.');
    console.error('Set it to your Supabase Postgres connection string with sslmode=require.');
    process.exit(1);
  }

  const migrationsDir = path.resolve(process.cwd(), 'supabase', 'migrations');
  let dirInfo;
  try {
    dirInfo = await stat(migrationsDir);
  } catch (e) {
    console.error(`Error: migrations directory not found at ${migrationsDir}`);
    process.exit(1);
  }
  if (!dirInfo.isDirectory()) {
    console.error(`Error: ${migrationsDir} is not a directory`);
    process.exit(1);
  }

  const files = (await readdir(migrationsDir))
    .filter(f => f.toLowerCase().endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) {
    console.log('No .sql migration files found. Nothing to do.');
    return;
  }

  const client = new Client({
    connectionString: conn,
    ssl: {
      rejectUnauthorized: false,
      checkServerIdentity: () => undefined,
      ca: false
    }
  });

  console.log(`Connecting to database...`);
  await client.connect();
  console.log(`Connected. Applying ${files.length} migrations from supabase/migrations`);

  // Create migrations tracking table if it doesn't exist
  await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Get already applied migrations
  const appliedResult = await client.query('SELECT filename FROM _migrations');
  const appliedMigrations = new Set(appliedResult.rows.map(row => row.filename));

  for (const file of files) {
    if (appliedMigrations.has(file)) {
      console.log(`Skipping ${file} (already applied)`);
      continue;
    }

    const full = path.join(migrationsDir, file);
    console.log(`\n--- Applying ${file} ---`);
    const sql = await readFile(full, 'utf8');
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`Applied ${file}`);
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error(`Failed on ${file}:`, err?.message || err);
      await client.end().catch(() => {});
      process.exit(1);
    }
  }

  await client.end();
  console.log('\nAll migrations applied successfully.');
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});
