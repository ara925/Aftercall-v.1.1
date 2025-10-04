import { supabase, handleSupabaseError } from '../lib/supabase'
import type { SignupData, SignInData, AuthUser, ApiResponse } from '../types'

export class AuthService {
  /**
   * Check if organization exists
   */
  static async checkOrganizationExists(organizationName: string): Promise<ApiResponse<boolean>> {
    try {
      const { data, error } = await supabase.rpc('check_organization_exists', {
        p_name: organizationName
      })

      if (error) {
        return handleSupabaseError(error)
      }

      return { data: data || false }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization admin info for contact
   */
  static async getOrganizationAdminInfo(organizationName: string): Promise<ApiResponse<{
    organization_name: string;
    admin_email: string;
    admin_name: string;
  }>> {
    try {
      const { data, error } = await supabase.rpc('get_organization_admin_info', {
        p_name: organizationName
      })

      if (error) {
        return handleSupabaseError(error)
      }

      if (!data || data.length === 0) {
        return { error: 'Organization admin information not found' }
      }

      return { data: data[0] }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Sign up a new user
   */
  static async signUp(data: SignupData): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('AuthService.signUp called with:', data);
      const { email, password, firstName, lastName } = data

      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          }
        }
      })

      console.log('Supabase signUp response:', { data: authData, error: authError });

      if (authError) {
        return handleSupabaseError(authError)
      }

      if (!authData.user) {
        return { error: 'Failed to create user account' }
      }

      // Profile is auto-created by a DB trigger on auth.users
      return {
        data: {
          id: authData.user.id,
          email: authData.user.email!,
        },
        message: 'Account created successfully. Please check your email to verify your account.'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Sign in user
   */
  static async signIn(data: SignInData): Promise<ApiResponse<AuthUser>> {
    try {
      const { email, password } = data

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        return handleSupabaseError(authError)
      }

      if (!authData.user) {
        return { error: 'Invalid credentials' }
      }

      // Get user profile - use maybeSingle to handle missing profiles gracefully
      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          *,
          organization:organizations(*),
          department:departments(*),
          role:roles(*)
        `)
        .eq('id', authData.user.id)
        .maybeSingle()

      if (profileError) {
        return handleSupabaseError(profileError)
      }

      // If no profile exists, create one and retry
      if (!profile) {
        console.log('🔧 No profile found for user, creating one...')
        await supabase
          .from('profiles')
          .upsert({
            id: authData.user.id,
            email: authData.user.email || ''
          }, { onConflict: 'id' })

        const retry = await supabase
          .from('profiles')
          .select(`
            *,
            organization:organizations(*),
            department:departments(*),
            role:roles(*)
          `)
          .eq('id', authData.user.id)
          .maybeSingle()
        
        profile = retry.data || null
        console.log('✅ Profile created/retrieved:', profile ? 'success' : 'failed')
      }

      return {
        data: {
          id: authData.user.id,
          email: authData.user.email!,
          profile: profile || null
        },
        message: 'Signed in successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Sign out user
   */
  static async signOut(): Promise<ApiResponse> {
    try {
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Signed out successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get current user
   */
  static async getCurrentUser(): Promise<ApiResponse<AuthUser>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError) {
        return handleSupabaseError(authError)
      }

      if (!user) {
        return { error: 'No authenticated user' }
      }

      // Try to get a profile row with organization and role data
      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          *,
          organization:organizations(*),
          department:departments(*),
          role:roles(*)
        `)
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) {
        return handleSupabaseError(profileError)
      }

      if (!profile) {
        // Create a minimal profile and retry once
        await supabase
          .from('profiles')
          .upsert({
            id: user.id,
            email: user.email || ''
          }, { onConflict: 'id' })

        const retry = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        profile = retry.data || null
      }

      return {
        data: {
          id: user.id,
          email: user.email!,
          profile: profile || null
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId: string, updates: Partial<{
    first_name: string
    last_name: string
    display_name: string
    avatar_url: string
    timezone: string
    language: string
  }>): Promise<ApiResponse> {
    try {
      // Whitelist allowed columns to avoid 400 errors from unknown fields
      const payload: Record<string, any> = {}
      const allowed = ['first_name', 'last_name', 'display_name', 'avatar_url', 'timezone', 'language'] as const
      for (const key of allowed) {
        const v = (updates as any)[key]
        if (typeof v !== 'undefined') payload[key] = v
      }
      payload.updated_at = new Date().toISOString()

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Profile updated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Reset password
   */
  static async resetPassword(email: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Password reset email sent' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Update password
   */
  static async updatePassword(newPassword: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Password updated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Verify email
   */
  static async verifyEmail(token: string, type: 'signup' | 'recovery'): Promise<ApiResponse> {
    try {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: type === 'signup' ? 'signup' : 'recovery'
      })

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Email verified successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Create organization for verified user (called after email verification)
   */
  static async createOrganizationForUser(organizationData: {
    name: string;
    slug: string;
    description?: string;
    website?: string;
    firstName?: string;
    lastName?: string;
  }): Promise<ApiResponse<any>> {
    try {
      // First check if organization already exists
      const orgExistsResult = await this.checkOrganizationExists(organizationData.name)
      if (orgExistsResult.error) {
        return orgExistsResult
      }

      if (orgExistsResult.data) {
        // Organization exists, get admin info
        const adminInfoResult = await this.getOrganizationAdminInfo(organizationData.name)
        if (adminInfoResult.data) {
          return {
            error: `ORGANIZATION_EXISTS:An organization named "${organizationData.name}" already exists. Please contact ${adminInfoResult.data.admin_name} (${adminInfoResult.data.admin_email}) to request an invitation to join.`
          }
        } else {
          return {
            error: `ORGANIZATION_EXISTS:An organization named "${organizationData.name}" already exists. Please contact the administrator to request an invitation to join.`
          }
        }
      }

      const { data, error } = await supabase.rpc('create_organization_with_user', {
        p_name: organizationData.name,
        p_slug: organizationData.slug,
        p_description: organizationData.description || null,
        p_website: organizationData.website || null,
        p_user_first_name: organizationData.firstName || null,
        p_user_last_name: organizationData.lastName || null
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
   * Get user profile
   */
  static async getProfile(userId: string): Promise<ApiResponse<any>> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) {
        return handleSupabaseError(error)
      }

      return { data }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization
   */
  static async getOrganization(organizationId: string): Promise<ApiResponse<any>> {
    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', organizationId)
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
   * Check if user has organization
   */
  static async hasOrganization(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', userId)
        .single()

      if (error || !data) {
        return false
      }

      return !!data.organization_id
    } catch (error) {
      return false
    }
  }

  /**
   * Subscribe to auth state changes
   */
  static onAuthStateChange(callback: (user: AuthUser | null) => void) {
    return supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const userResponse = await this.getCurrentUser()
        callback(userResponse.data || null)
      } else {
        callback(null)
      }
    })
  }
}