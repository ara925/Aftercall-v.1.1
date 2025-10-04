import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { OrganizationProvider, useOrganization } from '../OrganizationContext';
import { useAuth } from '../AuthContext';
import { OrganizationService } from '../../services/organization';
import type { Organization, Department, Role, Profile } from '../../types';

// Mock dependencies
jest.mock('../AuthContext');
jest.mock('../../services/organization');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockOrganizationService = OrganizationService as jest.Mocked<typeof OrganizationService>;

// Test component that uses the hooks
const TestComponent = () => {
  const { 
    organization, 
    loading, 
    error, 
    refreshOrganization,
    departments,
    refreshDepartments,
    roles,
    refreshRoles,
    members,
    getMembers
  } = useOrganization();

  return (
    <div>
      <div data-testid="org-loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="org-error">{error || 'no-error'}</div>
      <div data-testid="org-name">{organization?.name || 'no-org'}</div>
      <div data-testid="dept-count">{departments.length}</div>
      <div data-testid="dept-loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="roles-count">{roles.length}</div>
      <div data-testid="roles-loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="members-count">{members.length}</div>
      <div data-testid="members-loading">{loading ? 'loading' : 'not-loading'}</div>
      <button onClick={refreshOrganization} data-testid="refresh-org">Refresh Org</button>
      <button onClick={refreshDepartments} data-testid="refresh-dept">Refresh Departments</button>
      <button onClick={refreshRoles} data-testid="refresh-roles">Refresh Roles</button>
      <button onClick={getMembers} data-testid="refresh-members">Refresh Members</button>
    </div>
  );
};

const renderWithProvider = (children: React.ReactNode) => {
  return render(
    <OrganizationProvider>
      {children}
    </OrganizationProvider>
  );
};

describe('OrganizationContext', () => {
  const mockOrganization: Organization = {
    id: 'org-123',
    name: 'Test Organization',
    slug: 'test-org',
    description: 'A test organization',
    website: 'https://test.com',
    subscription_tier: 'free',
    max_users: 10,
    is_active: true,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  };

  const mockDepartments: Department[] = [
    {
      id: 'dept-1',
      name: 'Engineering',
      description: 'Software development team',
      organization_id: 'org-123',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    },
    {
      id: 'dept-2',
      name: 'Marketing',
      description: 'Marketing team',
      organization_id: 'org-123',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    }
  ];

  const mockRoles: Role[] = [
    {
      id: 'role-1',
      name: 'Admin',
      description: 'Administrator role',
      permissions: {
        can_manage_users: true,
        can_manage_meetings: true,
        can_view_analytics: true,
        can_manage_settings: true
      },
      organization_id: 'org-123',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    },
    {
      id: 'role-2',
      name: 'Member',
      description: 'Regular member role',
      permissions: {
        can_manage_users: false,
        can_manage_meetings: false,
        can_view_analytics: false,
        can_manage_settings: false
      },
      organization_id: 'org-123',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    }
  ];

  const mockMembers: Profile[] = [
    {
      id: 'user-1',
      email: 'user1@test.com',
      first_name: 'John',
      last_name: 'Doe',
      display_name: 'John Doe',
      avatar_url: null,
      timezone: null,
      language: null,
      organization_id: 'org-123',
      department_id: 'dept-1',
      role_id: 'role-1',
      subscription_tier: 'free',
      is_active: true,
      last_seen_at: '2024-01-15T10:00:00Z',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    },
    {
      id: 'user-2',
      email: 'user2@test.com',
      first_name: 'Jane',
      last_name: 'Smith',
      display_name: 'Jane Smith',
      avatar_url: null,
      timezone: null,
      language: null,
      organization_id: 'org-123',
      department_id: 'dept-2',
      role_id: 'role-2',
      subscription_tier: 'free',
      is_active: true,
      last_seen_at: '2024-01-15T10:00:00Z',
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-15T10:00:00Z'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default auth mock
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-123',
        email: 'test@example.com',
        user_metadata: {},
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2024-01-15T10:00:00Z'
      },
      profile: {
        id: 'user-123',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        display_name: 'Test User',
        avatar_url: null,
        timezone: null,
        language: null,
        organization_id: 'org-123',
        department_id: 'dept-1',
        role_id: 'role-1',
        subscription_tier: 'free',
        is_active: true,
        last_seen_at: '2024-01-15T10:00:00Z',
        created_at: '2024-01-15T10:00:00Z',
        updated_at: '2024-01-15T10:00:00Z'
      },
      organization: mockOrganization,
      loading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      resetPassword: jest.fn()
    });

    // Default service mocks
    mockOrganizationService.getOrganization.mockResolvedValue({
      data: mockOrganization,
      message: 'Success'
    });
    
    mockOrganizationService.getDepartments.mockResolvedValue({
      data: mockDepartments,
      message: 'Success'
    });
    
    mockOrganizationService.getRoles.mockResolvedValue({
      data: mockRoles,
      message: 'Success'
    });
    
    mockOrganizationService.getMembers.mockResolvedValue({
      data: mockMembers,
      message: 'Success'
    });
    
    mockOrganizationService.getOrganizationStats.mockResolvedValue({
      data: {
        total_members: 2,
        total_departments: 2,
        total_meetings: 0
      },
      message: 'Success'
    });
  });

  describe('OrganizationProvider', () => {
    it('should provide initial loading state', () => {
      renderWithProvider(<TestComponent />);
      
      expect(screen.getByTestId('org-loading')).toHaveTextContent('loading');
      expect(screen.getByTestId('dept-loading')).toHaveTextContent('loading');
      expect(screen.getByTestId('roles-loading')).toHaveTextContent('loading');
      expect(screen.getByTestId('members-loading')).toHaveTextContent('loading');
    });

    it('should load organization data successfully', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('org-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('org-name')).toHaveTextContent('Test Organization');
      expect(screen.getByTestId('org-error')).toHaveTextContent('no-error');
    });

    it('should load departments data successfully', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('dept-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('dept-count')).toHaveTextContent('2');
    });

    it('should load roles data successfully', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('roles-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('roles-count')).toHaveTextContent('2');
    });

    it('should load members data successfully', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('members-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('members-count')).toHaveTextContent('2');
    });

    it('should handle organization fetch error', async () => {
      // Mock useAuth to return profile with organization_id but no organization object
      mockUseAuth.mockReturnValue({
        user: {
          id: 'user-123',
          email: 'test@example.com',
          user_metadata: {},
          app_metadata: {},
          aud: 'authenticated',
          created_at: '2024-01-15T10:00:00Z'
        },
        profile: {
          id: 'user-123',
          email: 'test@example.com',
          first_name: 'Test',
          last_name: 'User',
          display_name: 'Test User',
          avatar_url: null,
          timezone: null,
          language: null,
          organization_id: 'org-123',
          department_id: 'dept-1',
          role_id: 'role-1',
          subscription_tier: 'free',
          is_active: true,
          last_seen_at: '2024-01-15T10:00:00Z',
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        },
        organization: null, // No organization object to trigger fetch
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        resetPassword: jest.fn()
      });
      
      mockOrganizationService.getOrganization.mockResolvedValue({
        error: 'Failed to fetch organization'
      });
      
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('org-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('org-error')).toHaveTextContent('Failed to fetch organization');
      expect(screen.getByTestId('org-name')).toHaveTextContent('no-org');
    });

    it('should handle departments fetch error', async () => {
      mockOrganizationService.getDepartments.mockResolvedValue({
        error: 'Failed to fetch departments'
      });
      
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('dept-loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('dept-count')).toHaveTextContent('0');
    });

    it('should not fetch data when user has no organization', async () => {
      mockUseAuth.mockReturnValue({
        user: {
          id: 'user-123',
          email: 'test@example.com',
          user_metadata: {},
          app_metadata: {},
          aud: 'authenticated',
          created_at: '2024-01-15T10:00:00Z'
        },
        profile: {
          id: 'user-123',
          email: 'test@example.com',
          first_name: 'Test',
          last_name: 'User',
          display_name: 'Test User',
          avatar_url: null,
          timezone: null,
          language: null,
          organization_id: null, // No organization
          department_id: null,
          role_id: null,
          subscription_tier: 'free',
          is_active: true,
          last_seen_at: '2024-01-15T10:00:00Z',
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        },
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        resetPassword: jest.fn()
      });
      
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('org-loading')).toHaveTextContent('not-loading');
      });
      
      expect(mockOrganizationService.getOrganization).not.toHaveBeenCalled();
      expect(mockOrganizationService.getDepartments).not.toHaveBeenCalled();
      expect(mockOrganizationService.getRoles).not.toHaveBeenCalled();
      expect(mockOrganizationService.getMembers).not.toHaveBeenCalled();
    });

    it('should refresh organization data when requested', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('org-loading')).toHaveTextContent('not-loading');
      });
      
      // Clear previous calls
      jest.clearAllMocks();
      
      // Mock updated data
      const updatedOrg = { ...mockOrganization, name: 'Updated Organization' };
      mockOrganizationService.getOrganization.mockResolvedValue({
        data: updatedOrg,
        message: 'Success'
      });
      
      // Trigger refresh
      act(() => {
        screen.getByTestId('refresh-org').click();
      });
      
      await waitFor(() => {
        expect(mockOrganizationService.getOrganization).toHaveBeenCalledWith('org-123');
      });
      
      await waitFor(() => {
        expect(screen.getByTestId('org-name')).toHaveTextContent('Updated Organization');
      });
    });

    it('should refresh departments when requested', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('dept-loading')).toHaveTextContent('not-loading');
      });
      
      // Clear previous calls
      jest.clearAllMocks();
      
      // Trigger refresh
      act(() => {
        screen.getByTestId('refresh-dept').click();
      });
      
      await waitFor(() => {
        expect(mockOrganizationService.getDepartments).toHaveBeenCalledWith('org-123');
      });
    });

    it('should refresh roles when requested', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('roles-loading')).toHaveTextContent('not-loading');
      });
      
      // Clear previous calls
      jest.clearAllMocks();
      
      // Trigger refresh
      act(() => {
        screen.getByTestId('refresh-roles').click();
      });
      
      await waitFor(() => {
        expect(mockOrganizationService.getRoles).toHaveBeenCalledWith('org-123');
      });
    });

    it('should refresh members when requested', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('members-loading')).toHaveTextContent('not-loading');
      });
      
      // Clear previous calls
      jest.clearAllMocks();
      
      // Trigger refresh
      act(() => {
        screen.getByTestId('refresh-members').click();
      });
      
      await waitFor(() => {
        expect(mockOrganizationService.getMembers).toHaveBeenCalledWith('org-123');
      });
    });
  });

  describe('Hook usage outside provider', () => {
    it('should throw error when useOrganization is used outside provider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      expect(() => {
        render(<TestComponent />);
      }).toThrow('useOrganization must be used within an OrganizationProvider');
      
      consoleSpy.mockRestore();
    });
  });
});