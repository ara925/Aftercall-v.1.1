import { supabase, handleSupabaseError } from '../lib/supabase'
import type { 
  Invitation, 
  InvitationInsert, 
  InvitationUpdate,
  InvitationWithOrganization,
  ApiResponse,
  PaginatedResponse
} from '../types'

export class InvitationService {
  /**
   * Send invitation to join organization
   */
  static async sendInvitation(
    orgId: string,
    invitedBy: string,
    email: string,
    roleId?: string,
    departmentId?: string,
    message?: string
  ): Promise<ApiResponse<Invitation>> {
    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id, organization_id')
        .eq('email', email)
        .single()

      if (existingUser) {
        if (existingUser.organization_id === orgId) {
          return {
            error: 'User is already a member of this organization',
            code: 'USER_ALREADY_MEMBER'
          }
        }
        return {
          error: 'User already belongs to another organization',
          code: 'USER_ALREADY_ASSIGNED'
        }
      }

      // Check if invitation already exists
      const { data: existingInvitation } = await supabase
        .from('invitations')
        .select('id, status')
        .eq('organization_id', orgId)
        .eq('email', email)
        .eq('status', 'pending')
        .single()

      if (existingInvitation) {
        return {
          error: 'Invitation already sent to this email',
          code: 'INVITATION_EXISTS'
        }
      }

      // Generate invitation token
      const token = crypto.randomUUID()
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7) // 7 days expiry

      const { data: invitation, error } = await supabase
        .from('invitations')
        .insert({
          organization_id: orgId,
          email,
          role_id: roleId,
          department_id: departmentId,
          invited_by: invitedBy,
          token,
          expires_at: expiresAt.toISOString(),
          message,
          status: 'pending'
        })
        .select()
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      // TODO: Send email notification
      // await this.sendInvitationEmail(invitation)

      return {
        data: invitation,
        message: 'Invitation sent successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get invitation by token
   */
  static async getInvitationByToken(token: string): Promise<ApiResponse<InvitationWithOrganization>> {
    try {
      const { data: invitation, error } = await supabase
        .from('invitations')
        .select(`
          *,
          organization:organizations(
            id,
            name,
            slug,
            logo_url,
            subscription_tier
          ),
          inviter:profiles!invitations_invited_by_fkey(
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          role:roles(
            id,
            name,
            description
          ),
          department:departments(
            id,
            name,
            description
          )
        `)
        .eq('token', token)
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      // Check if invitation is expired
      if (new Date(invitation.expires_at) < new Date()) {
        return {
          error: 'Invitation has expired',
          code: 'INVITATION_EXPIRED'
        }
      }

      // Check if invitation is already used
      if (invitation.status !== 'pending') {
        return {
          error: 'Invitation has already been used',
          code: 'INVITATION_USED'
        }
      }

      return { data: invitation }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Accept invitation and create user account
   */
  static async acceptInvitation(
    token: string,
    userData: {
      email: string
      password: string
      first_name: string
      last_name: string
      display_name?: string
    }
  ): Promise<ApiResponse<{ user: any; profile: any }>> {
    try {
      // Get invitation details
      const invitationResult = await this.getInvitationByToken(token)
      if (invitationResult.error) {
        return invitationResult
      }

      const invitation = invitationResult.data!

      // Verify email matches invitation
      if (invitation.email !== userData.email) {
        return {
          error: 'Email does not match invitation',
          code: 'EMAIL_MISMATCH'
        }
      }

      // Create user account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            first_name: userData.first_name,
            last_name: userData.last_name,
            display_name: userData.display_name || `${userData.first_name} ${userData.last_name}`,
            organization_id: invitation.organization_id,
            role_id: invitation.role_id,
            department_id: invitation.department_id
          }
        }
      })

      if (authError) {
        return handleSupabaseError(authError)
      }

      // Mark invitation as accepted
      await supabase
        .from('invitations')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('token', token)

      return {
        data: {
          user: authData.user,
          profile: authData.user?.user_metadata
        },
        message: 'Invitation accepted successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Decline invitation
   */
  static async declineInvitation(token: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('invitations')
        .update({
          status: 'declined',
          updated_at: new Date().toISOString()
        })
        .eq('token', token)
        .eq('status', 'pending')

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Invitation declined' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization invitations
   */
  static async getOrganizationInvitations(
    orgId: string,
    page: number = 1,
    limit: number = 20,
    status?: string
  ): Promise<ApiResponse<PaginatedResponse<Invitation>>> {
    try {
      let query = supabase
        .from('invitations')
        .select(`
          *,
          inviter:profiles!invitations_invited_by_fkey(
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          role:roles(
            name
          ),
          department:departments(
            name
          )
        `, { count: 'exact' })
        .eq('organization_id', orgId)

      if (status) {
        query = query.eq('status', status)
      }

      const from = (page - 1) * limit
      const to = from + limit - 1

      const { data, error, count } = await query
        .range(from, to)
        .order('created_at', { ascending: false })

      if (error) {
        return handleSupabaseError(error)
      }

      const totalPages = Math.ceil((count || 0) / limit)

      return {
        data: {
          data: data || [],
          count: count || 0,
          page,
          limit,
          totalPages
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Resend invitation
   */
  static async resendInvitation(invitationId: string): Promise<ApiResponse> {
    try {
      // Generate new token and extend expiry
      const token = crypto.randomUUID()
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      const { error } = await supabase
        .from('invitations')
        .update({
          token,
          expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', invitationId)
        .eq('status', 'pending')

      if (error) {
        return handleSupabaseError(error)
      }

      // TODO: Send email notification
      // await this.sendInvitationEmail(invitation)

      return { message: 'Invitation resent successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Cancel invitation
   */
  static async cancelInvitation(invitationId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('invitations')
        .update({
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', invitationId)
        .eq('status', 'pending')

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Invitation cancelled successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Delete invitation
   */
  static async deleteInvitation(invitationId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('invitations')
        .delete()
        .eq('id', invitationId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Invitation deleted successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get invitation statistics
   */
  static async getInvitationStats(orgId: string): Promise<ApiResponse<{
    total: number
    pending: number
    accepted: number
    declined: number
    expired: number
  }>> {
    try {
      const { data: invitations, error } = await supabase
        .from('invitations')
        .select('status, expires_at')
        .eq('organization_id', orgId)

      if (error) {
        return handleSupabaseError(error)
      }

      const now = new Date()
      const stats = {
        total: invitations?.length || 0,
        pending: 0,
        accepted: 0,
        declined: 0,
        expired: 0
      }

      invitations?.forEach(invitation => {
        if (invitation.status === 'pending' && new Date(invitation.expires_at) < now) {
          stats.expired++
        } else {
          switch (invitation.status) {
            case 'pending':
              stats.pending++
              break
            case 'accepted':
              stats.accepted++
              break
            case 'declined':
              stats.declined++
              break
          }
        }
      })

      return { data: stats }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Bulk send invitations
   */
  static async bulkSendInvitations(
    orgId: string,
    invitedBy: string,
    invitations: Array<{
      email: string
      role_id?: string
      department_id?: string
      message?: string
    }>
  ): Promise<ApiResponse<{ sent: number; failed: string[] }>> {
    try {
      const results = {
        sent: 0,
        failed: [] as string[]
      }

      for (const invitation of invitations) {
        const result = await this.sendInvitation(
          orgId,
          invitedBy,
          invitation.email,
          invitation.role_id,
          invitation.department_id,
          invitation.message
        )

        if (result.error) {
          results.failed.push(`${invitation.email}: ${result.error}`)
        } else {
          results.sent++
        }
      }

      return {
        data: results,
        message: `${results.sent} invitations sent successfully`
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Clean up expired invitations
   */
  static async cleanupExpiredInvitations(orgId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('invitations')
        .delete()
        .eq('organization_id', orgId)
        .eq('status', 'pending')
        .lt('expires_at', new Date().toISOString())

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Expired invitations cleaned up successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Send invitation email (placeholder for email service integration)
   */
  private static async sendInvitationEmail(invitation: Invitation): Promise<void> {
    // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
    console.log(`Sending invitation email to ${invitation.email}`)
    console.log(`Invitation link: ${window.location.origin}/invite/${invitation.token}`)
  }
}