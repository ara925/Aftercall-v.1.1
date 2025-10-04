import { supabase, handleSupabaseError } from '../lib/supabase'
import type { 
  Meeting, 
  MeetingInsert, 
  MeetingUpdate,
  MeetingWithParticipants,
  MeetingParticipant,
  MeetingParticipantInsert,
  MeetingFormData,
  ApiResponse,
  PaginatedResponse
} from '../types'

export class MeetingService {
  /**
   * Create a new meeting
   */
  static async createMeeting(
    orgId: string,
    userId: string,
    meetingData: MeetingFormData
  ): Promise<ApiResponse<Meeting>> {
    try {
      const { title, description, scheduled_at, duration_minutes, meeting_type, is_public, participants } = meetingData

      // Generate public access token if meeting is public
      const public_access_token = is_public ? crypto.randomUUID() : null

      const { data: meeting, error: meetingError } = await supabase
        .from('meetings')
        .insert({
          organization_id: orgId,
          title,
          description,
          scheduled_at,
          duration_minutes,
          meeting_type,
          is_public,
          public_access_token,
          status: 'scheduled',
          created_by: userId
        })
        .select()
        .single()

      if (meetingError) {
        return handleSupabaseError(meetingError)
      }

      // Add creator as host
      await this.addParticipant(meeting.id, {
        user_id: userId,
        role: 'host'
      })

      // Add other participants if provided
      if (participants && participants.length > 0) {
        for (const participantId of participants) {
          await this.addParticipant(meeting.id, {
            user_id: participantId,
            role: 'participant'
          })
        }
      }

      return {
        data: meeting,
        message: 'Meeting created successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get meeting by ID
   */
  static async getMeeting(meetingId: string): Promise<ApiResponse<MeetingWithParticipants>> {
    try {
      const { data: meeting, error: meetingError } = await supabase
        .from('meetings')
        .select(`
          *,
          creator:profiles!meetings_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .eq('id', meetingId)
        .single()

      if (meetingError) {
        return handleSupabaseError(meetingError)
      }

      // Get participants
      const { data: participants, error: participantsError } = await supabase
        .from('meeting_participants')
        .select(`
          *,
          user:profiles(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url,
            email
          )
        `)
        .eq('meeting_id', meetingId)
        .order('created_at')

      if (participantsError) {
        return handleSupabaseError(participantsError)
      }

      return {
        data: {
          ...meeting,
          participants
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get public meeting by access token
   */
  static async getPublicMeeting(token: string): Promise<ApiResponse<MeetingWithParticipants>> {
    try {
      const { data: meeting, error: meetingError } = await supabase
        .from('meetings')
        .select(`
          *,
          creator:profiles!meetings_created_by_fkey(
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .eq('public_access_token', token)
        .eq('is_public', true)
        .single()

      if (meetingError) {
        return handleSupabaseError(meetingError)
      }

      // Get participants (limited info for public access)
      const { data: participants, error: participantsError } = await supabase
        .from('meeting_participants')
        .select(`
          id,
          name,
          email,
          role,
          joined_at,
          left_at,
          duration_minutes
        `)
        .eq('meeting_id', meeting.id)
        .order('created_at')

      if (participantsError) {
        return handleSupabaseError(participantsError)
      }

      return {
        data: {
          ...meeting,
          participants
        }
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization meetings with pagination
   */
  static async getMeetings(
    orgId: string,
    page: number = 1,
    limit: number = 20,
    filters?: {
      status?: string
      meeting_type?: string
      created_by?: string
      search?: string
    },
    signal?: AbortSignal
  ): Promise<ApiResponse<PaginatedResponse<Meeting>>> {
    try {
      let query = supabase
        .from('meetings')
        .select(`
          *,
          creator:profiles!meetings_created_by_fkey(
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `, { count: 'exact' })
        .eq('organization_id', orgId)

      // Apply filters
      if (filters?.status) {
        query = query.eq('status', filters.status)
      }
      if (filters?.meeting_type) {
        query = query.eq('meeting_type', filters.meeting_type)
      }
      if (filters?.created_by) {
        query = query.eq('created_by', filters.created_by)
      }
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
      }

      // Apply pagination
      const from = (page - 1) * limit
      const to = from + limit - 1

      const queryWithPaging = query
        .range(from, to)
        .order('created_at', { ascending: false })
      
      const { data, error, count } = signal 
        ? await queryWithPaging.abortSignal(signal)
        : await queryWithPaging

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
   * Update meeting
   */
  static async updateMeeting(
    meetingId: string,
    updates: MeetingUpdate
  ): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('meetings')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Meeting updated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Delete meeting
   */
  static async deleteMeeting(meetingId: string): Promise<ApiResponse> {
    try {
      // Delete participants first
      await supabase
        .from('meeting_participants')
        .delete()
        .eq('meeting_id', meetingId)

      // Delete meeting
      const { error } = await supabase
        .from('meetings')
        .delete()
        .eq('id', meetingId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Meeting deleted successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Add participant to meeting
   */
  static async addParticipant(
    meetingId: string,
    participantData: Omit<MeetingParticipantInsert, 'meeting_id'>
  ): Promise<ApiResponse<MeetingParticipant>> {
    try {
      const { data, error } = await supabase
        .from('meeting_participants')
        .insert({
          ...participantData,
          meeting_id: meetingId
        })
        .select()
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return {
        data,
        message: 'Participant added successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Remove participant from meeting
   */
  static async removeParticipant(
    meetingId: string,
    participantId: string
  ): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('meeting_participants')
        .delete()
        .eq('meeting_id', meetingId)
        .eq('id', participantId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Participant removed successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Start meeting
   */
  static async startMeeting(meetingId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('meetings')
        .update({
          status: 'in_progress',
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Meeting started successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * End meeting
   */
  static async endMeeting(meetingId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('meetings')
        .update({
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Meeting ended successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Upload meeting recording
   */
  static async uploadRecording(
    meetingId: string,
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<ApiResponse<{ url: string }>> {
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${meetingId}-${Date.now()}.${fileExt}`
      const filePath = `recordings/${fileName}`

      // Upload file to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('meeting-recordings')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        return handleSupabaseError(uploadError)
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('meeting-recordings')
        .getPublicUrl(filePath)

      // Update meeting with recording URL
      const { error: updateError } = await supabase
        .from('meetings')
        .update({
          recording_url: publicUrl,
          recording_size: file.size,
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)

      if (updateError) {
        return handleSupabaseError(updateError)
      }

      return {
        data: { url: publicUrl },
        message: 'Recording uploaded successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Generate meeting summary (placeholder for AI integration)
   */
  static async generateSummary(meetingId: string, transcript: string): Promise<ApiResponse> {
    try {
      // This would integrate with an AI service like OpenAI
      // For now, we'll create a simple summary
      const summary = `Meeting summary generated from transcript (${transcript.length} characters)`
      
      const { error } = await supabase
        .from('meetings')
        .update({
          transcript,
          summary,
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Summary generated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get user's upcoming meetings
   */
  static async getUpcomingMeetings(userId: string, limit: number = 5): Promise<ApiResponse<Meeting[]>> {
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          creator:profiles!meetings_created_by_fkey(
            first_name,
            last_name,
            display_name
          )
        `)
        .or(`created_by.eq.${userId},id.in.(${await this.getUserMeetingIds(userId)})`)
        .eq('status', 'scheduled')
        .gte('scheduled_at', new Date().toISOString())
        .order('scheduled_at')
        .limit(limit)

      if (error) {
        return handleSupabaseError(error)
      }

      return { data: data || [] }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Helper to get meeting IDs where user is a participant
   */
  private static async getUserMeetingIds(userId: string): Promise<string> {
    const { data } = await supabase
      .from('meeting_participants')
      .select('meeting_id')
      .eq('user_id', userId)

    return data?.map(p => p.meeting_id).join(',') || ''
  }
}