# Database Migrations

This document explains how to manage database migrations for the Aftercall application.

## Overview

The application uses a custom migration system that tracks applied migrations in a `_migrations` table. This prevents duplicate application of migrations and allows for safe incremental updates.

## Commands

### Push Migrations to Remote Database

```bash
npm run db:push-remote
```

This command:
1. Connects to the remote Supabase database using `PG_CONNECTION_STRING`
2. Creates a `_migrations` tracking table if it doesn't exist
3. Applies only new migrations that haven't been applied yet
4. Records each successful migration in the tracking table
5. Uses transactions to ensure atomicity

### Mark Existing Migrations as Applied

If you have an existing database with tables already created, use this script to mark all current migrations as applied:

```bash
node scripts/mark-migrations-applied.js
```

## Migration Files

Migration files are located in `supabase/migrations/` and follow the naming convention:
- `001_initial_schema.sql`
- `002_chat_system.sql`
- `003_rls_policies.sql`
- etc.

Files are applied in alphabetical order.

## Environment Variables

Required environment variables:
- `PG_CONNECTION_STRING`: PostgreSQL connection string for your Supabase database

Example:
```
PG_CONNECTION_STRING=postgresql://postgres.xxx:password@aws-1-eu-north-1.pooler.supabase.com:6543/postgres?sslmode=require
```

## SSL Configuration

The migration scripts are configured to handle SSL certificate issues that may occur with some Supabase instances by setting `NODE_TLS_REJECT_UNAUTHORIZED=0`. This is handled automatically by the npm script.

## Troubleshooting

### "relation already exists" errors

If you get errors about tables already existing, run the mark-migrations script first:

```bash
node scripts/mark-migrations-applied.js
```

### SSL certificate errors

The scripts are configured to handle SSL issues automatically. If you still encounter problems, ensure your `PG_CONNECTION_STRING` includes `?sslmode=require`.

### Connection issues

Verify that:
1. Your `PG_CONNECTION_STRING` is correctly set in `.env`
2. Your Supabase database is accessible
3. The connection string includes the correct password and database details