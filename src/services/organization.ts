import { supabase, handleSupabaseError } from '../lib/supabase'
import type { 
  Organization, 
  OrganizationInsert, 
  OrganizationUpdate,
  OrganizationSetup,
  Department,
  DepartmentInsert,
  Role,
  RoleInsert,
  ApiResponse,
  OrganizationWithStats
} from '../types'

export class OrganizationService {
  /**
   * Create a new organization with default roles and departments
   */
  static async createOrganization(
    userId: string,
    orgData: OrganizationSetup
  ): Promise<ApiResponse<Organization>> {
    try {
      const { name, slug, description, website } = orgData

      // Let the database handle org creation atomically via RPC
      const { data, error } = await supabase.rpc('create_organization', {
        p_name: name,
        p_slug: slug,
        p_description: description,
        p_website: website
      })

      if (error) {
        return handleSupabaseError(error)
      }

      return {
        data,
        message: 'Organization created successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization by ID
   */
  static async getOrganization(orgId: string): Promise<ApiResponse<Organization>> {
    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', orgId)
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return { data }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization with statistics
   */
  static async getOrganizationWithStats(orgId: string): Promise<ApiResponse<OrganizationWithStats>> {
    try {
      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', orgId)
        .single()

      if (orgError) {
        return handleSupabaseError(orgError)
      }

      // Get user count
      const { count: userCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .eq('is_active', true)

      // Get meeting count
      const { count: meetingCount } = await supabase
        .from('meetings')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)

      // Get department count
      const { count: departmentCount } = await supabase
        .from('departments')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .eq('is_active', true)

      return {
        data: {
          ...org,
          user_count: userCount || 0,
          meeting_count: meetingCount || 0,
          department_count: departmentCount || 0
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Update organization
   */
  static async updateOrganization(
    orgId: string, 
    updates: OrganizationUpdate
  ): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', orgId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Organization updated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization departments
   */
  static async getDepartments(orgId: string, signal?: AbortSignal): Promise<ApiResponse<Department[]>> {
    try {
      const query = supabase
        .from('departments')
        .select('*')
        .eq('organization_id', orgId)
        .eq('is_active', true)
        .order('name')
      const { data, error } = signal ? await query.abortSignal(signal) : await query

      if (error) {
        return handleSupabaseError(error)
      }

      return { data }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Create department
   */
  static async createDepartment(
    orgId: string, 
    deptData: Omit<DepartmentInsert, 'organization_id'>
  ): Promise<ApiResponse<Department>> {
    try {
      const { data, error } = await supabase
        .from('departments')
        .insert({
          ...deptData,
          organization_id: orgId,
          is_active: true
        })
        .select()
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return {
        data,
        message: 'Department created successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }



  /**
   * Get organization members
   */
  static async getOrganizationMembers(orgId: string, signal?: AbortSignal): Promise<ApiResponse<any[]>> {
    try {
      const query = supabase
        .from('profiles')
        .select('*')
        .eq('organization_id', orgId)
        .eq('is_active', true)
      const { data, error } = signal ? await query.abortSignal(signal) : await query

      if (error) {
        return handleSupabaseError(error)
      }

      return { data }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization members (alias for getOrganizationMembers)
   */
  static async getMembers(orgId: string, signal?: AbortSignal): Promise<ApiResponse<any[]>> {
    return this.getOrganizationMembers(orgId, signal)
  }

  /**
   * Create custom role
   */
  static async createRole(
    orgId: string, 
    roleData: Omit<RoleInsert, 'organization_id' | 'is_system_role'>
  ): Promise<ApiResponse<Role>> {
    try {
      const { data, error } = await supabase
        .from('roles')
        .insert({
          ...roleData,
          organization_id: orgId,
          is_system_role: false,
          is_active: true
        })
        .select()
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return {
        data,
        message: 'Role created successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Check if slug is available
   */
  static async isSlugAvailable(slug: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('id')
        .eq('slug', slug)
        .maybeSingle()

      if (error) return true // be permissive on transient errors
      return !data
    } catch (error) {
      return true // If error, assume slug is available
    }
  }

  /**
   * Generate slug from organization name
   */
  static generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 50)
  }



  /**
   * Remove member from organization
   */
  static async removeMember(userId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          organization_id: null,
          department_id: null,
          role_id: null,
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Member removed successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization roles
   */
  static async getRoles(orgId: string, signal?: AbortSignal): Promise<ApiResponse<Role[]>> {
    try {
      const query = supabase
        .from('roles')
        .select('*')
        .eq('organization_id', orgId)
        .eq('is_active', true)
        .order('name')
      const { data, error } = signal ? await query.abortSignal(signal) : await query

      if (error) {
        return handleSupabaseError(error)
      }

      return { data }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization statistics
   */
  static async getOrganizationStats(orgId: string, signal?: AbortSignal): Promise<ApiResponse<any>> {
    try {
      const q1 = supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .eq('is_active', true)
      const q2 = supabase
        .from('meetings')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
      const q3 = supabase
        .from('departments')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .eq('is_active', true)

      const [{ count: userCount }, { count: meetingCount }, { count: departmentCount }] = await Promise.all([
        signal ? q1.abortSignal(signal) : q1,
        signal ? q2.abortSignal(signal) : q2,
        signal ? q3.abortSignal(signal) : q3,
      ])

      return {
        data: {
          total_members: userCount || 0,
          total_meetings: meetingCount || 0,
          total_departments: departmentCount || 0
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Delete organization
   */
  static async deleteOrganization(orgId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('organizations')
        .delete()
        .eq('id', orgId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Organization deleted successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }
}