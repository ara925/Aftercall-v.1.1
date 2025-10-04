import { AuthService } from '../auth';

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      getUser: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      updateUser: jest.fn(),
      verifyOtp: jest.fn(),
      onAuthStateChange: jest.fn()
    },
    from: jest.fn()
  },
  handleSupabaseError: jest.fn((error) => ({ error: error.message || 'An error occurred' }))
}));

// Import after mocking
import { supabase } from '../../lib/supabase';

const mockSupabase = supabase as any;

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('should sign up a user successfully', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com'
      };

      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      const result = await AuthService.signUp({
        email: 'test@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
        confirmPassword: 'password123',
        jobTitle: 'Developer',
        department: 'Engineering'
      });

      expect(result.data).toEqual({
        id: 'user-1',
        email: 'test@example.com'
      });
      expect(result.message).toBe('Account created successfully. Please check your email to verify your account.');
    });

    it('should handle sign up error', async () => {
      const mockError = new Error('Email already exists');
      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: null },
        error: mockError
      });

      const result = await AuthService.signUp({
        email: 'test@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
        confirmPassword: 'password123',
        jobTitle: 'Developer',
        department: 'Engineering'
      });

      expect(result.data).toBeUndefined();
      expect(result.error).toBe('Email already exists');
    });
  });

  describe('signIn', () => {
    it('should sign in a user successfully', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com'
      };

      const mockProfile = {
        id: 'user-1',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User'
      };

      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockProfile,
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.signIn({
        email: 'test@example.com',
        password: 'password123'
      });

      expect(result.data).toEqual({
        id: 'user-1',
        email: 'test@example.com',
        profile: mockProfile
      });
      expect(result.message).toBe('Signed in successfully');
    });

    it('should handle sign in error', async () => {
      const mockError = new Error('Invalid credentials');
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: mockError
      });

      const result = await AuthService.signIn({
        email: 'test@example.com',
        password: 'password123'
      });

      expect(result.data).toBeUndefined();
      expect(result.error).toBe('Invalid credentials');
    });
  });

  describe('signOut', () => {
    it('should sign out successfully', async () => {
      mockSupabase.auth.signOut.mockResolvedValue({
        error: null
      });

      const result = await AuthService.signOut();

      expect(result.message).toBe('Signed out successfully');
    });

    it('should handle sign out error', async () => {
      const mockError = new Error('Sign out failed');
      mockSupabase.auth.signOut.mockResolvedValue({
        error: mockError
      });

      const result = await AuthService.signOut();

      expect(result.error).toBe('Sign out failed');
    });
  });

  describe('getCurrentUser', () => {
    it('should get current user successfully', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com'
      };

      const mockProfile = {
        id: 'user-1',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User'
      };

      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: mockProfile,
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.getCurrentUser();

      expect(result.data).toEqual({
        id: 'user-1',
        email: 'test@example.com',
        profile: mockProfile
      });
    });

    it('should create profile if missing', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com'
      };

      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      // First call returns no profile
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: null,
              error: null
            })
          })
        })
      } as any);

      // Upsert call
      mockSupabase.from.mockReturnValueOnce({
        upsert: jest.fn().mockReturnValue({
          onConflict: jest.fn().mockResolvedValue({
            data: null,
            error: null
          })
        })
      } as any);

      // Second profile fetch
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: { id: 'user-1', email: 'test@example.com' },
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.getCurrentUser();

      expect(result.data?.profile).toEqual({
        id: 'user-1',
        email: 'test@example.com'
      });
    });

    it('should handle no authenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null
      });

      const result = await AuthService.getCurrentUser();

      expect(result.error).toBe('No authenticated user');
    });
  });

  describe('updateProfile', () => {
    it('should update profile successfully', async () => {
      mockSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null
          })
        })
      } as any);

      const result = await AuthService.updateProfile('user-1', {
        first_name: 'Updated',
        last_name: 'Name'
      });

      expect(result.message).toBe('Profile updated successfully');
    });

    it('should handle update error', async () => {
      const mockError = new Error('Update failed');
      mockSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: mockError
          })
        })
      } as any);

      const result = await AuthService.updateProfile('user-1', {
        first_name: 'Updated'
      });

      expect(result.error).toBe('Update failed');
    });
  });

  describe('resetPassword', () => {
    it('should send reset password email', async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: null
      });

      const result = await AuthService.resetPassword('test@example.com');

      expect(result.message).toBe('Password reset email sent');
    });

    it('should handle reset password error', async () => {
      const mockError = new Error('Reset failed');
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: mockError
      });

      const result = await AuthService.resetPassword('test@example.com');

      expect(result.error).toBe('Reset failed');
    });
  });

  describe('updatePassword', () => {
    it('should update password successfully', async () => {
      mockSupabase.auth.updateUser.mockResolvedValue({
        data: { user: {} },
        error: null
      });

      const result = await AuthService.updatePassword('newpassword123');

      expect(result.message).toBe('Password updated successfully');
    });

    it('should handle password update error', async () => {
      const mockError = new Error('Password update failed');
      mockSupabase.auth.updateUser.mockResolvedValue({
        data: { user: null },
        error: mockError
      });

      const result = await AuthService.updatePassword('newpassword123');

      expect(result.error).toBe('Password update failed');
    });
  });

  describe('getProfile', () => {
    it('should get user profile', async () => {
      const mockProfile = {
        id: 'user-1',
        email: 'test@example.com',
        first_name: 'Test'
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: mockProfile,
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.getProfile('user-1');

      expect(result.data).toEqual(mockProfile);
    });
  });

  describe('hasOrganization', () => {
    it('should return true if user has organization', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { organization_id: 'org-1' },
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.hasOrganization('user-1');

      expect(result).toBe(true);
    });

    it('should return false if user has no organization', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { organization_id: null },
              error: null
            })
          })
        })
      } as any);

      const result = await AuthService.hasOrganization('user-1');

      expect(result).toBe(false);
    });
  });
});