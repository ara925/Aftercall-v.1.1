import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../AuthContext';
import { supabase } from '../../lib/supabase';
import { AuthService } from '../../services/auth';

// Mock AuthService
jest.mock('../../services/auth', () => ({
  AuthService: {
    signUp: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
    resetPassword: jest.fn(),
    updatePassword: jest.fn(),
    updateProfile: jest.fn(),
    getOrganization: jest.fn(),
  },
}));

// Mock Supabase for auth state changes
jest.mock('../../lib/supabase', () => ({
  handleSupabaseError: jest.fn((error) => ({ success: false, error: error.message || 'An error occurred' })),
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
  },
}));

// Mock React Router
jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;
const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;

// Test component to access auth context
const TestComponent = () => {
  const { user, loading, signIn, signUp, signOut, resetPassword } = useAuth();
  
  return (
    <div>
      <div data-testid="loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="user">{user ? user.email : 'no-user'}</div>
      <button onClick={() => signIn('test@example.com', 'password')}>Sign In</button>
      <button onClick={() => signUp('test@example.com', 'password', { full_name: 'Test User' })}>Sign Up</button>
      <button onClick={signOut}>Sign Out</button>
      <button onClick={() => resetPassword('test@example.com')}>Reset Password</button>
    </div>
  );
};

const renderWithProvider = (component: React.ReactElement) => {
  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    
    (mockSupabase.auth.onAuthStateChange as jest.Mock).mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
      error: null
    });
    
    // Default AuthService mocks
    mockAuthService.signIn.mockResolvedValue({ data: { id: '123', email: 'test@example.com' } });
    mockAuthService.signUp.mockResolvedValue({ data: { id: '123', email: 'test@example.com' } });
    mockAuthService.signOut.mockResolvedValue({ message: 'Signed out successfully' });
    mockAuthService.resetPassword.mockResolvedValue({ message: 'Password reset email sent' });
  });

  describe('Initial State', () => {
    it('should start with loading state', () => {
      renderWithProvider(<TestComponent />);
      expect(screen.getByTestId('loading')).toHaveTextContent('loading');
    });

    it('should show no user initially', async () => {
      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });
      
      expect(screen.getByTestId('user')).toHaveTextContent('no-user');
    });
  });

  describe('Sign In', () => {
    it('should sign in user successfully', async () => {
      mockAuthService.signIn.mockResolvedValue({
        data: {
          id: '123',
          email: 'test@example.com',
        },
        message: 'Signed in successfully'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const signInButton = screen.getByText('Sign In');
      await act(async () => {
        await userEvent.click(signInButton);
      });

      expect(mockAuthService.signIn).toHaveBeenCalledWith('test@example.com', 'password');
    });

    it('should handle sign in error', async () => {
      mockAuthService.signIn.mockResolvedValue({
        error: 'Invalid credentials'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const signInButton = screen.getByText('Sign In');
      await act(async () => {
        await userEvent.click(signInButton);
      });

      expect(mockAuthService.signIn).toHaveBeenCalledWith('test@example.com', 'password');
    });
  });

  describe('Sign Up', () => {
    it('should sign up user successfully', async () => {
      mockAuthService.signUp.mockResolvedValue({
        data: {
          id: '123',
          email: 'test@example.com',
        },
        message: 'Account created successfully'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const signUpButton = screen.getByText('Sign Up');
      await act(async () => {
        await userEvent.click(signUpButton);
      });

      expect(mockAuthService.signUp).toHaveBeenCalledWith('test@example.com', 'password', { full_name: 'Test User' });
    });

    it('should handle sign up error', async () => {
      mockAuthService.signUp.mockResolvedValue({
        error: 'Email already registered'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const signUpButton = screen.getByText('Sign Up');
      await act(async () => {
        await userEvent.click(signUpButton);
      });

      expect(mockAuthService.signUp).toHaveBeenCalledWith('test@example.com', 'password', { full_name: 'Test User' });
    });
  });

  describe('Sign Out', () => {
    it('should sign out user successfully', async () => {
      mockAuthService.signOut.mockResolvedValue({
        message: 'Signed out successfully'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const signOutButton = screen.getByText('Sign Out');
      await act(async () => {
        await userEvent.click(signOutButton);
      });

      expect(mockAuthService.signOut).toHaveBeenCalled();
    });
  });

  describe('Reset Password', () => {
    it('should reset password successfully', async () => {
      mockAuthService.resetPassword.mockResolvedValue({
        message: 'Password reset email sent'
      });

      renderWithProvider(<TestComponent />);
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      const resetButton = screen.getByText('Reset Password');
      await act(async () => {
        await userEvent.click(resetButton);
      });

      expect(mockAuthService.resetPassword).toHaveBeenCalledWith('test@example.com');
    });
  });
});