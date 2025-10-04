import 'dotenv/config';
import { Client } from 'pg';
import { readdir } from 'fs/promises';
import path from 'path';
import process from 'process';

async function main() {
  const conn = process.env.PG_CONNECTION_STRING;
  if (!conn) {
    console.error('Error: PG_CONNECTION_STRING environment variable is not set.');
    process.exit(1);
  }

  const client = new Client({
    connectionString: conn,
    ssl: {
      rejectUnauthorized: false,
      checkServerIdentity: () => undefined
    }
  });

  console.log('Connecting to database...');
  await client.connect();
  console.log('Connected.');

  // Create migrations tracking table
  await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  console.log('Created _migrations table.');

  // Get all migration files
  const migrationsDir = path.resolve(process.cwd(), 'supabase', 'migrations');
  const files = (await readdir(migrationsDir))
    .filter(f => f.toLowerCase().endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  console.log(`Found ${files.length} migration files.`);

  // Mark all as applied
  for (const file of files) {
    try {
      await client.query(
        'INSERT INTO _migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING',
        [file]
      );
      console.log(`Marked ${file} as applied.`);
    } catch (err) {
      console.error(`Failed to mark ${file}:`, err.message);
    }
  }

  await client.end();
  console.log('All existing migrations marked as applied.');
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});