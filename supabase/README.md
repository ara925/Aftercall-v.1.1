# Supabase Setup Guide

This guide will help you set up Supabase for the Aftercall application, both for local development and production deployment.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- [Docker](https://www.docker.com/) (for local development)

## Local Development Setup

### 1. Install Supabase CLI

```bash
# Using npm
npm install -g supabase

# Using yarn
yarn global add supabase

# Using homebrew (macOS)
brew install supabase/tap/supabase
```

### 2. Initialize Supabase

From the project root directory:

```bash
# Initialize Supabase (if not already done)
supabase init

# Start the local Supabase stack
supabase start
```

This will start:
- PostgreSQL database on `localhost:54322`
- API server on `localhost:54321`
- Supabase Studio on `localhost:54323`
- Inbucket (email testing) on `localhost:54324`

### 3. Apply Database Migrations

The migrations will automatically be applied when you start Supabase. If you need to apply them manually:

```bash
# Reset and apply all migrations
supabase db reset

# Or apply new migrations
supabase db push
```

### 4. Access Supabase Studio

Open your browser and go to `http://localhost:54323` to access the Supabase Studio dashboard where you can:
- View and edit your database tables
- Test API endpoints
- Manage authentication
- View logs and metrics

## Production Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - Name: `aftercall-app`
   - Database Password: (generate a strong password)
   - Region: (choose closest to your users)

### 2. Get Project Credentials

After your project is created:

1. Go to Settings → API
2. Copy your:
   - Project URL
   - `anon` public key
   - `service_role` secret key (for server-side operations)

### 3. Update Environment Variables

Update your production `.env` file:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_actual_anon_key
```

### 4. Deploy Database Schema

```bash
# Link your local project to the remote Supabase project
supabase link --project-ref your-project-ref

# Push your local database changes to the remote project
supabase db push
```

## Database Schema Overview

The database includes the following main tables:

### Core Tables
- **organizations**: Multi-tenant organization data
- **profiles**: User profiles (extends Supabase auth.users)
- **departments**: Organizational departments
- **roles**: Role-based access control

### Feature Tables
- **meetings**: Meeting records with recording support
- **meeting_participants**: Meeting attendance tracking
- **tasks**: Task management with assignments
- **invitations**: Organization invitation system

### Security Features
- **Row Level Security (RLS)**: Enabled on all tables
- **Multi-tenant isolation**: Data is isolated by organization
- **Role-based permissions**: Granular access control
- **Automatic triggers**: For timestamps and data validation

## Key Features

### 1. Multi-Tenant Architecture
- Each organization's data is completely isolated
- Users can only access data from their organization
- Admins have elevated permissions within their organization

### 2. Role-Based Access Control
Four default roles are created for each organization:
- **Admin**: Full access to organization data
- **Manager**: Team management and oversight
- **Member**: Standard user access
- **Guest**: Limited read-only access

### 3. Meeting Management
- Support for internal, external, and public meetings
- Recording upload and storage
- Public access tokens for external sharing
- Participant tracking and analytics

### 4. Task Management
- Task assignment and tracking
- Integration with meetings (action items)
- Priority and status management
- Due date tracking

## Useful Commands

```bash
# Start local Supabase
supabase start

# Stop local Supabase
supabase stop

# Reset local database
supabase db reset

# Generate TypeScript types
supabase gen types typescript --local > src/types/database.ts

# View local database URL
supabase status

# View logs
supabase logs

# Create a new migration
supabase migration new migration_name
```

## Troubleshooting

### Common Issues

1. **Port conflicts**: If ports 54321-54324 are in use, you can change them in `supabase/config.toml`

2. **Docker issues**: Make sure Docker is running before starting Supabase

3. **Migration errors**: Reset the database with `supabase db reset`

4. **Connection issues**: Check that your environment variables are correct

### Getting Help

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase CLI Reference](https://supabase.com/docs/reference/cli)
- [Supabase Community](https://github.com/supabase/supabase/discussions)

## Security Considerations

1. **Never commit real credentials**: Use `.env.local` for sensitive data
2. **Use RLS policies**: All tables have Row Level Security enabled
3. **Validate inputs**: Always validate data on both client and server
4. **Regular backups**: Set up automated backups for production
5. **Monitor access**: Use Supabase analytics to monitor API usage

## Next Steps

After setting up Supabase:

1. Test the authentication flow
2. Create your first organization
3. Invite team members
4. Start creating meetings and tasks
5. Configure any additional integrations