import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AdminDashboardPage from '../AdminDashboardPage';
import { AuthContext } from '../../../contexts/AuthContext';
import { OrganizationContext } from '../../../contexts/OrganizationContext';
import { MeetingContext } from '../../../contexts/MeetingContext';
import { TaskContext } from '../../../contexts/TaskContext';

// Mock Supabase
jest.mock('../../../lib/supabase', () => ({
  handleSupabaseError: jest.fn((error) => ({ success: false, error: error.message || 'An error occurred' })),
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
    },
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      insert: jest.fn(),
      update: jest.fn(() => ({
        eq: jest.fn(),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(),
      })),
    })),
  },
}));

// Mock services
jest.mock('../../../services/organization');
jest.mock('../../../services/meeting');
jest.mock('../../../services/task');

// Don't mock contexts at module level - we'll provide them in tests

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock auth context
const mockAuthContext = {
  user: {
    id: '1',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'admin@example.com',
    email_confirmed_at: new Date().toISOString(),
    phone: '',
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {
      provider: 'email',
      providers: ['email'],
    },
    user_metadata: {
      full_name: 'Admin User',
      avatar_url: '',
    },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  profile: {
    id: '1',
    full_name: 'Admin User',
    avatar_url: '',
    email: 'admin@example.com',
    role: 'admin',
    department: 'IT',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  organization: {
    id: 'org-1',
    name: 'Test Organization',
    domain: 'test.com',
    settings: {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  loading: false,
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  updatePassword: jest.fn(),
  updateProfile: jest.fn(),
  refreshOrganization: jest.fn(),
  hasPermission: jest.fn().mockReturnValue(true),
  isAdmin: jest.fn().mockReturnValue(true),
  isMember: jest.fn().mockReturnValue(false)
};

const mockOrgContext = {
  organization: {
    id: 'org-1',
    name: 'Test Organization',
    domain: 'test.com',
    settings: {},
  },
  members: [
    {
      id: '1',
      email: 'admin@example.com',
      first_name: 'Admin',
      last_name: 'User',
      role: 'admin',
      status: 'active',
      department: 'IT',
      last_active: new Date().toISOString(),
    },
    {
      id: '2',
      email: 'user@example.com',
      first_name: 'Regular',
      last_name: 'User',
      role: 'member',
      status: 'active',
      department: 'Sales',
      last_active: new Date().toISOString(),
    },
  ],
  loading: false,
  inviteUser: jest.fn(),
  updateMember: jest.fn(),
  removeMember: jest.fn(),
  updateOrganization: jest.fn(),
};

const mockMeetingContext = {
  meetings: [],
  currentMeeting: null,
  participants: [],
  loading: false,
  createMeeting: jest.fn(),
  getMeeting: jest.fn(),
  getMeetingByToken: jest.fn(),
  updateMeeting: jest.fn(),
  deleteMeeting: jest.fn(),
  getMeetings: jest.fn(),
  refreshMeetings: jest.fn(),
  setCurrentMeeting: jest.fn(),
  clearCurrentMeeting: jest.fn(),
  startMeeting: jest.fn(),
  endMeeting: jest.fn(),
  addParticipant: jest.fn(),
  removeParticipant: jest.fn(),
  updateParticipantRole: jest.fn(),
  getParticipants: jest.fn(),
  uploadRecording: jest.fn(),
  generateSummary: jest.fn(),
  updateNotes: jest.fn(),
  getMeetingById: jest.fn(),
  getUpcomingMeetings: jest.fn(() => []),
  getPastMeetings: jest.fn(() => []),
  getTodaysMeetings: jest.fn(() => []),
};

const mockTaskContext = {
  tasks: [],
  userTasks: [],
  currentTask: null,
  loading: false,
  getTasksByUser: jest.fn(),
  getTasksByProject: jest.fn(),
  getTasksByStatus: jest.fn(),
  getTasksByPriority: jest.fn(),
  getTasksByAssignee: jest.fn(),
  getCompletedTasks: jest.fn(),
  getPendingTasks: jest.fn(),
  getHighPriorityTasks: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  deleteTask: jest.fn(),
  assignTask: jest.fn(),
};

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthContext.Provider value={mockAuthContext}>
        <OrganizationContext.Provider value={mockOrgContext}>
          <MeetingContext.Provider value={mockMeetingContext}>
            <TaskContext.Provider value={mockTaskContext}>
              {component}
            </TaskContext.Provider>
          </MeetingContext.Provider>
        </OrganizationContext.Provider>
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render admin dashboard with all sections', () => {
      renderWithProviders(<AdminDashboardPage />);
      
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
      expect(screen.getByText('System Health')).toBeInTheDocument();
      expect(screen.getByText('Quick Actions')).toBeInTheDocument();
      expect(screen.getByText('Recent Users')).toBeInTheDocument();
    });

    it('should display overview metrics', () => {
      renderWithProviders(<AdminDashboardPage />);
      
      expect(screen.getByText('Total Users')).toBeInTheDocument();
      expect(screen.getByText('Active Users')).toBeInTheDocument();
      expect(screen.getByText('Total Meetings')).toBeInTheDocument();
      expect(screen.getByText('Total Tasks')).toBeInTheDocument();
    });

    it('should display quick action buttons', () => {
      renderWithProviders(<AdminDashboardPage />);
      
      expect(screen.getByText('Manage Users')).toBeInTheDocument();
      expect(screen.getByText('Security Settings')).toBeInTheDocument();
      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.getByText('Send Announcement')).toBeInTheDocument();
    });

    it('should display user management preview', () => {
      renderWithProviders(<AdminDashboardPage />);
      
      expect(screen.getByText('Recent Users')).toBeInTheDocument();
      expect(screen.getByText('Admin User')).toBeInTheDocument();
      expect(screen.getByText('Regular User')).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('should navigate to users page when Manage Users is clicked', async () => {
      renderWithProviders(<AdminDashboardPage />);
      
      const manageUsersButton = screen.getByText('Manage Users');
      await act(async () => {
        fireEvent.click(manageUsersButton);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/admin/users');
    });

    it('should navigate to settings page when Security Settings is clicked', async () => {
      renderWithProviders(<AdminDashboardPage />);
      
      const settingsButton = screen.getByText('Security Settings');
      await act(async () => {
        fireEvent.click(settingsButton);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/admin/settings');
    });

    it('should navigate to analytics page when Analytics is clicked', async () => {
      renderWithProviders(<AdminDashboardPage />);
      
      const analyticsButton = screen.getByText('Analytics');
      await act(async () => {
        fireEvent.click(analyticsButton);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/admin/analytics');
    });

    it('should navigate to audit logs when Audit Logs is clicked', async () => {
      renderWithProviders(<AdminDashboardPage />);
      
      const auditLogsButton = screen.getByText('Audit Logs');
      await act(async () => {
        fireEvent.click(auditLogsButton);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/admin/audit');
    });

    it('should navigate to users page when View all users is clicked', async () => {
      renderWithProviders(<AdminDashboardPage />);
      
      const viewAllUsersButton = screen.getByText('View all users');
      await act(async () => {
        fireEvent.click(viewAllUsersButton);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/admin/users');
    });
  });
});
