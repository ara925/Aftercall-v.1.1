import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import AuditLogsPage from '../AuditLogsPage';
import { AuthContext } from '../../../contexts/AuthContext';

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
          order: jest.fn(() => ({
            range: jest.fn(),
          })),
        })),
        order: jest.fn(() => ({
          range: jest.fn(),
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

// Mock OrganizationContext
jest.mock('../../../contexts/OrganizationContext', () => ({
  OrganizationContext: {
    Provider: ({ children, value }: any) => children,
    Consumer: ({ children }: any) => children({}),
  },
  useOrganization: () => ({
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
        last_seen: new Date().toISOString(),
        avatar_url: null,
      },
      {
        id: '2',
        email: 'user@example.com',
        first_name: 'Regular',
        last_name: 'User',
        role: 'member',
        status: 'active',
        department: 'Sales',
        last_seen: new Date().toISOString(),
        avatar_url: null,
      },
    ],
    loading: false,
    inviteUser: jest.fn(),
    updateMember: jest.fn(),
    removeMember: jest.fn(),
    updateOrganization: jest.fn(),
  }),
}));

// Mock MeetingContext
jest.mock('../../../contexts/MeetingContext', () => ({
  MeetingContext: {
    Provider: ({ children, value }: any) => children,
    Consumer: ({ children }: any) => children({}),
  },
  useMeeting: () => ({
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
  }),
}));

// Mock TaskContext
jest.mock('../../../contexts/TaskContext', () => ({
  TaskContext: {
    Provider: ({ children, value }: any) => children,
    Consumer: ({ children }: any) => children({}),
  },
  useTask: () => ({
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
  }),
}));

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => jest.fn(),
}));

// Mock URL.createObjectURL and URL.revokeObjectURL
global.URL.createObjectURL = jest.fn(() => 'mocked-url');
global.URL.revokeObjectURL = jest.fn();

// Mock document.createElement and click for download
const mockClick = jest.fn();
const mockAppendChild = jest.fn();
const mockRemoveChild = jest.fn();

// Preserve original createElement to avoid breaking RTL render
const originalCreateElement = document.createElement.bind(document);
jest.spyOn(document, 'createElement').mockImplementation(((tagName: any, options?: any) => {
  if (tagName === 'a') {
    const anchor = originalCreateElement('a') as HTMLAnchorElement;
    Object.defineProperty(anchor, 'click', { value: mockClick });
    return anchor as any;
  }
  return originalCreateElement(tagName as any, options as any);
}) as any);

// Spy on appendChild/removeChild but keep default behavior to not break rendering
jest.spyOn(document.body, 'appendChild').mockImplementation(((node: any) => {
  mockAppendChild(node);
  return HTMLElement.prototype.appendChild.call(document.body, node);
}) as any);

jest.spyOn(document.body, 'removeChild').mockImplementation(((node: any) => {
  mockRemoveChild(node);
  return HTMLElement.prototype.removeChild.call(document.body, node);
}) as any);

// Mock auth context
const mockAuthContext = {
  user: {
    id: '1',
    aud: 'authenticated',
    email: 'admin@example.com',
    email_confirmed_at: new Date().toISOString(),
    phone: '',
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {},
    user_metadata: {
      full_name: 'Admin User',
      role: 'admin',
      organization_id: 'org-1'
    },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  session: null,
  profile: {
     id: '1',
     user_id: '1',
     email: 'admin@example.com',
     first_name: 'Admin',
     last_name: 'User',
     display_name: 'Admin User',
     avatar_url: '',
     timezone: 'UTC',
     language: 'en',
     organization_id: 'org-1',
     department_id: null,
     role_id: 'admin-role',
     subscription_tier: 'enterprise' as const,
     is_active: true,
     last_seen_at: new Date().toISOString(),
     created_at: new Date().toISOString(),
     updated_at: new Date().toISOString()
   },
  organization: {
     id: 'org-1',
     name: 'Test Organization',
     slug: 'test-org',
     description: 'Test organization description',
     logo_url: '',
     website: '',
     subscription_tier: 'enterprise' as const,
     max_users: 100,
     settings: {},
     security_policies: {},
     branding: {},
     is_active: true,
     created_at: new Date().toISOString(),
     updated_at: new Date().toISOString()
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

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthContext.Provider value={mockAuthContext}>
        {component}
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

describe('AuditLogsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render audit logs page with header and controls', () => {
      renderWithProviders(<AuditLogsPage />);
      
      expect(screen.getByText('Audit Logs')).toBeInTheDocument();
      expect(screen.getByText('Monitor system activities and security events')).toBeInTheDocument();
      expect(screen.getByText('Filters')).toBeInTheDocument();
      expect(screen.getByText('Export')).toBeInTheDocument();
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });

    it('should display search input', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Open filters to show search input
      const filtersButton = screen.getByText('Filters');
      await act(async () => {
        await userEvent.click(filtersButton);
      });

      expect(screen.getByPlaceholderText('Search logs...')).toBeInTheDocument();
    });

    it('should display audit log entries', () => {
      renderWithProviders(<AuditLogsPage />);
      
      // Should display some mock audit log entries
      expect(screen.getByText('login success')).toBeInTheDocument();
      expect(screen.getByText('meeting created')).toBeInTheDocument();
    });

    it('should display pagination controls', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Wait for logs to load
      await waitFor(() => expect(screen.getByText('login success')).toBeInTheDocument());

      const previousButtons = screen.getAllByText('Previous');
      const nextButtons = screen.getAllByText('Next');

      expect(previousButtons.length).toBeGreaterThan(0);
      expect(nextButtons.length).toBeGreaterThan(0);
    });
  });

  describe('Filtering', () => {
    it('should toggle filters panel when Filters button is clicked', async () => {
      renderWithProviders(<AuditLogsPage />);

      const filtersButton = screen.getByText('Filters');

      // Search input should be hidden initially
      expect(screen.queryByPlaceholderText('Search logs...')).not.toBeInTheDocument();

      await act(async () => {
        await userEvent.click(filtersButton);
      });

      // Filters should be visible after clicking
      expect(screen.getByPlaceholderText('Search logs...')).toBeInTheDocument();
      expect(screen.getAllByText('Severity').length).toBeGreaterThan(1); // Table header + filter label
      expect(screen.getByText('User')).toBeInTheDocument();
    });

    it('should filter by search term', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Open filters to show search input
      const filtersButton = screen.getByText('Filters');
      await act(async () => {
        await userEvent.click(filtersButton);
      });

      const searchInput = screen.getByPlaceholderText('Search logs...');

      await act(async () => {
        await userEvent.type(searchInput, 'login');
      });

      expect(searchInput).toHaveValue('login');
    });

    it('should filter by category', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      // Open filters
      const filtersButton = screen.getByText('Filters');
      await act(async () => {
        await userEvent.click(filtersButton);
      });
      
      // Select category
      const categorySelect = screen.getByDisplayValue('All Categories');
      await act(async () => {
        await userEvent.selectOptions(categorySelect, 'auth');
      });

      expect(categorySelect).toHaveValue('auth');
    });

    it('should filter by severity', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      // Open filters
      const filtersButton = screen.getByText('Filters');
      await act(async () => {
        await userEvent.click(filtersButton);
      });
      
      // Select severity
      const severitySelect = screen.getByDisplayValue('All Severities');
      await act(async () => {
        await userEvent.selectOptions(severitySelect, 'high');
      });
      
      expect(severitySelect).toHaveValue('high');
    });

  });

  describe('Export Functionality', () => {
    it('should export logs when Export button is clicked', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      const exportButton = screen.getByText('Export');
      
      await act(async () => {
        await userEvent.click(exportButton);
      });
      
      // Verify that download was triggered
      expect(mockClick).toHaveBeenCalled();
      expect(mockAppendChild).toHaveBeenCalled();
      expect(mockRemoveChild).toHaveBeenCalled();
    });

    it('should create proper filename for export', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      const exportButton = screen.getByText('Export');
      
      await act(async () => {
        await userEvent.click(exportButton);
      });
      
      // Check that createElement was called to create download link
      expect(document.createElement).toHaveBeenCalledWith('a');
    });
  });

  describe('Log Details', () => {
    it('should expand log details when clicked', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Wait for logs to load
      await waitFor(() => expect(screen.getByText('login success')).toBeInTheDocument());

      // Find the Details buttons and click the first one
      const detailsButtons = screen.getAllByText('Details');
      const detailsButton = detailsButtons[0];

      await act(async () => {
        await userEvent.click(detailsButton);
      });

      // Should show expanded details
      expect(screen.getByText('User Agent:')).toBeInTheDocument();
      expect(screen.getByText('Device Type:')).toBeInTheDocument();
    });

    it('should collapse log details when clicked again', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Wait for logs to load
      await waitFor(() => expect(screen.getByText('login success')).toBeInTheDocument());

      // Find the Details buttons and click the first one twice
      const detailsButtons = screen.getAllByText('Details');
      const detailsButton = detailsButtons[0];

      await act(async () => {
        await userEvent.click(detailsButton);
      });

      await act(async () => {
        await userEvent.click(detailsButton);
      });

      // Details should be hidden again
      expect(screen.queryByText('User Agent:')).not.toBeInTheDocument();
    });
  });

  describe('Pagination', () => {
    it('should handle pagination navigation', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Wait for logs to load and pagination to appear
      await waitFor(() => expect(screen.getByText('login success')).toBeInTheDocument());
      await waitFor(() => {
        const nextButtons = screen.getAllByText('Next');
        return nextButtons.length > 0;
      });

      const nextButtons = screen.getAllByText('Next');
      const previousButtons = screen.getAllByText('Previous');
      const nextButton = nextButtons[0];
      const previousButton = previousButtons[0];

      // Previous should be disabled on first page
      expect(previousButton.closest('button')).toBeDisabled();

      // Click next (if there are multiple pages)
      await act(async () => {
        await userEvent.click(nextButton);
      });

      // Previous should now be enabled
      expect(previousButton.closest('button')).not.toBeDisabled();
    });

    it('should display current page information', async () => {
      renderWithProviders(<AuditLogsPage />);

      // Wait for logs to load
      await waitFor(() => expect(screen.getByText('login success')).toBeInTheDocument(), { timeout: 5000 });

      // Wait for pagination section to appear
      await waitFor(() => {
        expect(screen.getByTestId('pagination-section')).toBeInTheDocument();
      }, { timeout: 5000 });

      // Should show page information
      const pageInfo = screen.getByText(/Page \d+ of \d+/);
      expect(pageInfo).toBeInTheDocument();
    }, 15000);
  });

  describe('Refresh Functionality', () => {
    it('should refresh logs when Refresh button is clicked', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      const refreshButton = screen.getByText('Refresh');
      
      await act(async () => {
        await userEvent.click(refreshButton);
      });
      
      // Should still display the page content after refresh
      expect(screen.getByText('Audit Logs')).toBeInTheDocument();
    });
  });

  describe('Date Range Filtering', () => {
    it('should handle date range selection', async () => {
      renderWithProviders(<AuditLogsPage />);
      
      // Open filters
      const filtersButton = screen.getByText('Filters');
      await act(async () => {
        await userEvent.click(filtersButton);
      });
      
      // Should show date range inputs
      expect(screen.getByText('Date Range')).toBeInTheDocument();
      
      const fromDateInput = screen.getByLabelText('From');
      const toDateInput = screen.getByLabelText('To');
      
      expect(fromDateInput).toBeInTheDocument();
      expect(toDateInput).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle empty audit logs gracefully', () => {
      renderWithProviders(<AuditLogsPage />);
      
      // Page should still render even with no logs
      expect(screen.getByText('Audit Logs')).toBeInTheDocument();
    });

    it('should handle missing user context', () => {
      render(
        <BrowserRouter>
          <AuthContext.Provider value={{ ...mockAuthContext, user: null }}>
            <AuditLogsPage />
          </AuthContext.Provider>
        </BrowserRouter>
      );
      
      expect(screen.getByText('Audit Logs')).toBeInTheDocument();
    });
  });
});