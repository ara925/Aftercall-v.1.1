import { OrganizationService } from '../organization';
import { supabase } from '../../lib/supabase';
import type { OrganizationSetup, Organization, Department, Role } from '../../types';

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      single: jest.fn(),
      limit: jest.fn().mockReturnThis()
    }))
  },
  handleSupabaseError: jest.fn((error) => ({ error: error.message || 'Database error' }))
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('OrganizationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrganization', () => {
    const mockOrgData: OrganizationSetup = {
      name: 'Test Organization',
      slug: 'test-org',
      description: 'A test organization',
      website: 'https://test.com'
    };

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

    it('should create organization successfully', async () => {
      // Mock slug availability check
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: null })
      } as any);

      // Mock organization creation
      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockOrganization, error: null })
      } as any);

      // Mock roles creation
      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue({
          data: [
            { id: 'role-1', name: 'Owner', organization_id: 'org-123' },
            { id: 'role-2', name: 'Admin', organization_id: 'org-123' },
            { id: 'role-3', name: 'Member', organization_id: 'org-123' }
          ],
          error: null
        })
      } as any);

      // Mock department creation
      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: { id: 'dept-1', name: 'General', organization_id: 'org-123' },
          error: null
        })
      } as any);

      // Mock profile update
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ error: null })
      } as any);

      const result = await OrganizationService.createOrganization('user-123', mockOrgData);

      expect(result.data).toEqual(mockOrganization);
      expect(result.message).toBe('Organization created successfully');
      expect(result.error).toBeUndefined();
    });

    it('should return error if slug is taken', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { id: 'existing-org' }, error: null })
      } as any);

      const result = await OrganizationService.createOrganization('user-123', mockOrgData);

      expect(result.error).toBe('Organization slug is already taken');
      expect(result.data).toBeUndefined();
    });

    it('should handle organization creation error', async () => {
      // Mock slug availability check
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: null })
      } as any);

      // Mock organization creation error
      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Creation failed' } })
      } as any);

      const result = await OrganizationService.createOrganization('user-123', mockOrgData);

      expect(result.error).toBe('Database error');
    });
  });

  describe('getOrganization', () => {
    it('should get organization by ID', async () => {
      const mockOrg = {
        id: 'org-123',
        name: 'Test Org',
        slug: 'test-org'
      };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockOrg, error: null })
      } as any);

      const result = await OrganizationService.getOrganization('org-123');

      expect(result.data).toEqual(mockOrg);
      expect(mockSupabase.from).toHaveBeenCalledWith('organizations');
    });

    it('should handle organization not found', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } })
      } as any);

      const result = await OrganizationService.getOrganization('nonexistent');

      expect(result.error).toBe('Database error');
    });
  });

  describe('updateOrganization', () => {
    it('should update organization successfully', async () => {
      const updateData = { name: 'Updated Name', description: 'Updated description' };
      const updatedOrg = { id: 'org-123', ...updateData };

      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: updatedOrg, error: null })
      } as any);

      const result = await OrganizationService.updateOrganization('org-123', updateData);

      expect(result.data).toEqual(updatedOrg);
      expect(result.message).toBe('Organization updated successfully');
    });

    it('should handle update error', async () => {
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Update failed' } })
      } as any);

      const result = await OrganizationService.updateOrganization('org-123', { name: 'New Name' });

      expect(result.error).toBe('Database error');
    });
  });

  describe('getDepartments', () => {
    it('should get organization departments', async () => {
      const mockDepartments = [
        { id: 'dept-1', name: 'Engineering', organization_id: 'org-123' },
        { id: 'dept-2', name: 'Marketing', organization_id: 'org-123' }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockDepartments, error: null })
      } as any);

      const result = await OrganizationService.getDepartments('org-123');

      expect(result.data).toEqual(mockDepartments);
      expect(mockSupabase.from).toHaveBeenCalledWith('departments');
    });

    it('should handle departments fetch error', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: null, error: { message: 'Fetch failed' } })
      } as any);

      const result = await OrganizationService.getDepartments('org-123');

      expect(result.error).toBe('Database error');
    });
  });

  describe('getRoles', () => {
    it('should get organization roles', async () => {
      const mockRoles = [
        { id: 'role-1', name: 'Admin', organization_id: 'org-123' },
        { id: 'role-2', name: 'Member', organization_id: 'org-123' }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockRoles, error: null })
      } as any);

      const result = await OrganizationService.getRoles('org-123');

      expect(result.data).toEqual(mockRoles);
      expect(mockSupabase.from).toHaveBeenCalledWith('roles');
    });
  });

  describe('getMembers', () => {
    it('should get organization members with relations', async () => {
      const mockMembers = [
        {
          id: 'user-1',
          email: 'user1@test.com',
          organization_id: 'org-123',
          department: { name: 'Engineering' },
          role: { name: 'Admin', permissions: {} }
        },
        {
          id: 'user-2',
          email: 'user2@test.com',
          organization_id: 'org-123',
          department: { name: 'Marketing' },
          role: { name: 'Member', permissions: {} }
        }
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockMembers, error: null })
      } as any);

      const result = await OrganizationService.getMembers('org-123');

      expect(result.data).toEqual(mockMembers);
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    });
  });

  describe('generateSlug', () => {
    it('should generate slug from organization name', () => {
      expect(OrganizationService.generateSlug('My Test Organization')).toBe('my-test-organization');
      expect(OrganizationService.generateSlug('Company & Co.')).toBe('company-co');
      expect(OrganizationService.generateSlug('  Spaces  ')).toBe('spaces');
      expect(OrganizationService.generateSlug('123 Numbers')).toBe('123-numbers');
    });

    it('should handle special characters and length limits', () => {
      const longName = 'A'.repeat(100);
      const slug = OrganizationService.generateSlug(longName);
      expect(slug.length).toBeLessThanOrEqual(50);
      expect(slug).toBe('a'.repeat(50));
    });

    it('should handle empty and invalid inputs', () => {
      expect(OrganizationService.generateSlug('')).toBe('');
      expect(OrganizationService.generateSlug('!!!')).toBe('');
      expect(OrganizationService.generateSlug('---')).toBe('');
    });
  });

  describe('getOrganizationStats', () => {
    it('should get organization statistics', async () => {
      const mockStats = {
        total_members: 25,
        total_departments: 5,
        total_meetings: 150,
        active_meetings: 3
      };

      // Mock multiple queries for stats
      mockSupabase.from
        .mockReturnValueOnce({
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({ data: { count: 25 }, error: null })
        } as any)
        .mockReturnValueOnce({
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({ data: { count: 5 }, error: null })
        } as any)
        .mockReturnValueOnce({
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({ data: { count: 150 }, error: null })
        } as any)
        .mockReturnValueOnce({
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({ data: { count: 3 }, error: null })
        } as any);

      const result = await OrganizationService.getOrganizationStats('org-123');

      expect(result.data).toEqual({
        total_members: 25,
        total_departments: 5,
        total_meetings: 150,
        active_meetings: 3
      });
    });
  });

  describe('deleteOrganization', () => {
    it('should delete organization successfully', async () => {
      mockSupabase.from.mockReturnValueOnce({
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ error: null })
      } as any);

      const result = await OrganizationService.deleteOrganization('org-123');

      expect(result.message).toBe('Organization deleted successfully');
      expect(result.error).toBeUndefined();
    });

    it('should handle delete error', async () => {
      mockSupabase.from.mockReturnValueOnce({
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ error: { message: 'Delete failed' } })
      } as any);

      const result = await OrganizationService.deleteOrganization('org-123');

      expect(result.error).toBe('Database error');
    });
  });
});