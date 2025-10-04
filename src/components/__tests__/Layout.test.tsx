import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import Layout from '../Layout';

// Mock contexts
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: jest.fn()
}));

jest.mock('../../contexts/OrganizationContext', () => ({
  useOrganization: jest.fn()
}));

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: '/dashboard' }),
  Outlet: () => <div data-testid="outlet">Page Content</div>
}));

// Mock NotificationDropdown
jest.mock('../NotificationDropdown', () => {
  return function MockNotificationDropdown() {
    return <div data-testid="notification-dropdown">Notifications</div>;
  };
});

import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseOrganization = useOrganization as jest.MockedFunction<typeof useOrganization>;

describe('Layout', () => {
  const mockUser: User = {
    id: '1',
    aud: 'authenticated',
    email: 'test@example.com',
    email_confirmed_at: new Date().toISOString(),
    phone: '',
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {},
    user_metadata: {
      full_name: 'Test User',
      role: 'member'
    },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const mockOrganization = {
    id: 'org-1',
    name: 'Test Organization',
    slug: 'test-org',
    description: null,
    logo_url: null,
    website: null,
    subscription_tier: 'free' as const,
    max_users: null,
    settings: null,
    security_policies: null,
    branding: null,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const mockSignOut = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: mockUser,
      session: null,
      profile: null,
      organization: null,
      loading: false,
      signUp: jest.fn(),
      signIn: jest.fn(),
      signOut: mockSignOut,
      resetPassword: jest.fn(),
      updatePassword: jest.fn(),
      updateProfile: jest.fn(),
      refreshOrganization: jest.fn(),
      reloadProfile: jest.fn(),
      hasPermission: jest.fn(),
      isAdmin: jest.fn(),
      isMember: jest.fn()
    });

    mockUseOrganization.mockReturnValue({
      organization: mockOrganization,
      departments: [],
      roles: [],
      members: [],
      stats: null,
      loading: false,
      error: null,
      updateOrganization: jest.fn(),
      refreshOrganization: jest.fn(),
      createDepartment: jest.fn(),
      updateDepartment: jest.fn(),
      deleteDepartment: jest.fn(),
      refreshDepartments: jest.fn(),
      createRole: jest.fn(),
      updateRole: jest.fn(),
      deleteRole: jest.fn(),
      refreshRoles: jest.fn(),
      getMembers: jest.fn(),
      updateMember: jest.fn(),
      removeMember: jest.fn(),
      refreshStats: jest.fn(),
      getDepartmentById: jest.fn(),
      getRoleById: jest.fn(),
      getMemberById: jest.fn(),
      getDepartmentMembers: jest.fn(),
      getRoleMembers: jest.fn()
    });
  });

  it('should render layout with sidebar and header', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    expect(screen.getByText('Aftercall')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Meetings')).toBeInTheDocument();
    expect(screen.getByText('Tasks')).toBeInTheDocument();
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByTestId('notification-dropdown')).toBeInTheDocument();
    expect(screen.getByTestId('outlet')).toBeInTheDocument();
  });

  it('should show organization info in sidebar', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    expect(screen.getByText('Test Organization')).toBeInTheDocument();
    expect(screen.getByText('2 members')).toBeInTheDocument();
  });

  it('should highlight current navigation item', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    const dashboardLink = screen.getByText('Dashboard').closest('a');
    expect(dashboardLink).toHaveClass('bg-blue-100', 'text-blue-900');
  });

  it('should not show admin navigation for non-admin users', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });

  it('should show admin navigation for admin users', () => {
    mockUseAuth.mockReturnValue({
      user: { ...mockUser, user_metadata: { ...mockUser.user_metadata, role: 'admin' } },
      session: null,
      profile: null,
      organization: null,
      loading: false,
      signUp: jest.fn(),
      signIn: jest.fn(),
      signOut: mockSignOut,
      resetPassword: jest.fn(),
      updatePassword: jest.fn(),
      updateProfile: jest.fn(),
      refreshOrganization: jest.fn(),
      reloadProfile: jest.fn(),
      hasPermission: jest.fn(),
      isAdmin: jest.fn(),
      isMember: jest.fn()
    });

    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('should toggle mobile sidebar', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    const menuButton = screen.getByRole('button', { name: /menu/i });
    fireEvent.click(menuButton);

    // Mobile sidebar should be visible
    const mobileSidebar = screen.getByText('Aftercall').closest('.fixed');
    expect(mobileSidebar).toBeInTheDocument();
  });

  it('should toggle user menu', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    const userMenuButton = screen.getByText('Test User').closest('button')!;
    fireEvent.click(userMenuButton);

    expect(screen.getByText('Profile Settings')).toBeInTheDocument();
    expect(screen.getByText('Sign out')).toBeInTheDocument();
  });

  it('should handle sign out', async () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    const userMenuButton = screen.getByText('Test User').closest('button')!;
    fireEvent.click(userMenuButton);

    const signOutButton = screen.getByText('Sign out');
    fireEvent.click(signOutButton);

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });


  it('should show user icon when no avatar', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    // Should show UserIcon (rendered as SVG)
    const userIcon = screen.getByRole('img', { hidden: true });
    expect(userIcon).toBeInTheDocument();
  });

  it('should handle missing organization gracefully', () => {
    mockUseOrganization.mockReturnValue({
      organization: null,
      departments: [],
      roles: [],
      members: [],
      stats: null,
      loading: false,
      error: null,
      updateOrganization: jest.fn(),
      refreshOrganization: jest.fn(),
      createDepartment: jest.fn(),
      updateDepartment: jest.fn(),
      deleteDepartment: jest.fn(),
      refreshDepartments: jest.fn(),
      createRole: jest.fn(),
      updateRole: jest.fn(),
      deleteRole: jest.fn(),
      refreshRoles: jest.fn(),
      getMembers: jest.fn(),
      updateMember: jest.fn(),
      removeMember: jest.fn(),
      refreshStats: jest.fn(),
      getDepartmentById: jest.fn(),
      getRoleById: jest.fn(),
      getMemberById: jest.fn(),
      getDepartmentMembers: jest.fn(),
      getRoleMembers: jest.fn()
    });

    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    );

    expect(screen.queryByText('Organization')).not.toBeInTheDocument();
  });
});