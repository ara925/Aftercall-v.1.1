# Aftercall App

## Description

Aftercall is a comprehensive task management and collaboration platform designed to streamline team productivity and communication. Built with modern web technologies, it provides a unified interface for managing tasks, scheduling meetings, real-time chat, organization administration, and system oversight.

The application enables teams to:
- Create and track tasks with detailed comments and mentions
- Schedule and manage meetings with participant tracking
- Communicate in real-time through integrated chat rooms
- Manage organizational structure with roles and departments
- Access administrative controls for system analytics and user management
- Receive real-time notifications for all updates

## Features

### Core Functionality
- **Task Management**: Create, assign, prioritize, and track tasks with status updates, comments, and @mentions
- **Meeting Management**: Schedule meetings, invite participants, and track attendance
- **Real-time Chat**: Create chat rooms for team communication with persistent message history
- **Organization Management**: Manage teams, departments, roles, and member permissions
- **Notifications System**: Real-time notifications for task updates, meeting invites, and chat messages

### Administrative Features
- **Admin Dashboard**: System overview with analytics and key metrics
- **User Management**: Admin controls for user accounts and permissions
- **Audit Logs**: Track system activities and changes
- **System Settings**: Configure application-wide settings
- **Analytics**: View usage statistics and performance metrics

### Additional Features
- **Responsive Design**: Optimized for desktop and mobile devices
- **Dark/Light Theme**: User preference for interface appearance
- **Multi-organization Support**: Users can belong to multiple organizations
- **Role-based Access Control**: Granular permissions system
- **Data Export**: Export tasks, meetings, and reports

## Technology Stack

### Frontend
- **React 19**: Modern React with hooks and concurrent features
- **TypeScript**: Type-safe JavaScript for better development experience
- **Vite**: Fast build tool and development server
- **React Router**: Client-side routing for single-page application
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent UI elements

### Backend & Database
- **Supabase**: Backend-as-a-Service providing:
  - PostgreSQL database
  - Authentication system
  - Real-time subscriptions
  - File storage
  - Row Level Security (RLS)

### Development & Testing
- **Jest**: Unit testing framework
- **React Testing Library**: Testing utilities for React components
- **Playwright**: End-to-end testing framework
- **ESLint**: Code linting and formatting
- **TypeScript**: Type checking and compilation

### Additional Libraries
- **React Hook Form**: Form management with validation
- **Zod**: Schema validation
- **Date-fns**: Date manipulation utilities
- **clsx**: Conditional CSS class management

## Installation and Setup

### Prerequisites
- Node.js (version 18 or higher)
- npm or yarn package manager
- Supabase account and project

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd aftercall-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy the environment template:
     ```bash
     cp .env.example .env
     ```
   - Fill in your Supabase credentials in `.env`:
     ```
     VITE_SUPABASE_URL=your-supabase-url
     VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
     ```

4. **Database Setup**
   - Ensure your Supabase project is configured
   - Run database migrations if needed:
     ```bash
     npm run db:push-remote
     ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5173`

## Usage Guide

### Getting Started
1. **Sign Up/Login**: Create an account or sign in with existing credentials
2. **Create Organization**: Set up your organization and invite team members
3. **Explore Features**: Navigate through the dashboard to access different modules

### Key Workflows

#### Task Management
- Navigate to Tasks section
- Create new tasks with title, description, assignee, and due date
- Update task status and add comments
- Use @mentions to notify team members

#### Meeting Management
- Access Meetings section
- Schedule new meetings with date, time, and participants
- View meeting details and attendance
- Edit or cancel existing meetings

#### Chat System
- Go to Chat section
- Create or join chat rooms
- Send messages and share files
- View message history

#### Organization Settings
- Manage team members and roles
- Configure departments and permissions
- Update organization information

#### Admin Features (Admin Users Only)
- Access Admin Dashboard for system overview
- View analytics and audit logs
- Manage users and system settings

## Testing

### Unit Tests
Run unit tests with Jest:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Generate coverage report:
```bash
npm run test:coverage
```

### End-to-End Tests
Run E2E tests with Playwright:
```bash
npm run test:e2e
```

Run tests with browser UI:
```bash
npm run test:e2e:ui
```

View test reports:
```bash
npm run test:e2e:report
```

### Testing Structure
- **Unit Tests**: Located in `__tests__` folders alongside components and services
- **E2E Tests**: Located in `tests/e2e/` directory
- **Test Coverage**: Includes components, services, contexts, and utilities

## Deployment

### Build Process
1. **Build the application**
   ```bash
   npm run build
   ```

2. **Preview build locally**
   ```bash
   npm run preview
   ```

### Deployment Options

#### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

#### Netlify
1. Build command: `npm run build`
2. Publish directory: `dist`
3. Set environment variables in Netlify dashboard

#### Manual Deployment
1. Upload the `dist` folder to your web server
2. Ensure proper CORS configuration for Supabase
3. Set up SSL certificate for production

### Environment Variables for Production
Ensure these are set in your deployment platform:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Database Migrations

The application uses Supabase for database management. See `DATABASE_MIGRATIONS.md` for detailed migration procedures.

Key migration commands:
```bash
# Push local migrations to remote
npm run db:push-remote
```

## Contributing

We welcome contributions to improve Aftercall! Please follow these guidelines:

### Development Workflow
1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Make your changes**
4. **Add tests** for new functionality
5. **Run the test suite**
   ```bash
   npm test
   npm run test:e2e
   ```
6. **Commit your changes**
   ```bash
   git commit -m "Add: brief description of changes"
   ```
7. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```
8. **Create a Pull Request**

### Code Standards
- Follow TypeScript best practices
- Use ESLint configuration for code formatting
- Write comprehensive tests for new features
- Update documentation for API changes
- Maintain consistent naming conventions

### Commit Message Format
Use conventional commit format:
- `feat:` for new features
- `fix:` for bug fixes
- `docs:` for documentation updates
- `test:` for test-related changes
- `refactor:` for code refactoring

### Reporting Issues
- Use GitHub Issues for bug reports and feature requests
- Provide detailed steps to reproduce bugs
- Include browser/OS information when relevant

## License

This project is licensed under the MIT License. See the LICENSE file for details.

## Support

For support and questions:
- Check the documentation in this README
- Review existing GitHub Issues
- Create a new Issue for bugs or feature requests

## Changelog

See the CHANGELOG.md file for version history and updates.
