import { supabase } from '../lib/supabase'
import type {
  TaskComment,
  TaskCommentInsert,
  TaskCommentUpdate,
  TaskCommentWithUser,
  TaskMention,
  TaskMentionInsert,
  TaskActivity,
  TaskActivityWithUser,
  TaskMentionWithUsers,
  ApiResponse,
  PaginatedResponse
} from '../types'

export class TaskCollaborationService {
  // Comment operations
  static async createComment(data: TaskCommentInsert): Promise<ApiResponse<TaskComment>> {
    try {
      const { data: comment, error } = await supabase
        .from('task_comments')
        .insert(data)
        .select()
        .single()

      if (error) throw error

      // Create mentions if any
      if (data.mentions && Array.isArray(data.mentions) && data.mentions.length > 0) {
        await this.createMentions(comment.id, data.task_id, data.mentions as string[], data.user_id)
      }

      // Log activity
      await this.logActivity({
        task_id: data.task_id,
        user_id: data.user_id,
        action_type: 'commented',
        action_data: { comment_id: comment.id }
      })

      return { data: comment }
    } catch (error: any) {
      return { error: error.message }
    }
  }

  static async getTaskComments(
    taskId: string,
    page = 1,
    limit = 20
  ): Promise<PaginatedResponse<TaskCommentWithUser>> {
    try {
      const offset = (page - 1) * limit

      const { data: comments, error, count } = await supabase
        .from('task_comments')
        .select(`
          *,
          user:profiles(*)
        `, { count: 'exact' })
        .eq('task_id', taskId)
        .is('reply_to', null) // Only top-level comments
        .order('created_at', { ascending: true })
        .range(offset, offset + limit - 1)

      if (error) throw error

      // Get replies for each comment
      const commentsWithReplies = await Promise.all(
        (comments || []).map(async (comment) => {
          const { data: replies } = await supabase
            .from('task_comments')
            .select(`
              *,
              user:profiles(*)
            `)
            .eq('reply_to', comment.id)
            .order('created_at', { ascending: true })

          return {
            ...comment,
            replies: replies || []
          }
        })
      )

      const totalPages = Math.ceil((count || 0) / limit)

      return {
        data: commentsWithReplies,
        count: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error: any) {
      return {
        data: [],
        count: 0,
        page,
        limit,
        totalPages: 0
      }
    }
  }

  static async updateComment(
    commentId: string,
    data: TaskCommentUpdate
  ): Promise<ApiResponse<TaskComment>> {
    try {
      const { data: comment, error } = await supabase
        .from('task_comments')
        .update(data)
        .eq('id', commentId)
        .select()
        .single()

      if (error) throw error

      return { data: comment }
    } catch (error: any) {
      return { error: error.message }
    }
  }

  static async deleteComment(commentId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('task_comments')
        .delete()
        .eq('id', commentId)

      if (error) throw error

      return { message: 'Comment deleted successfully' }
    } catch (error: any) {
      return { error: error.message }
    }
  }

  // Mention operations
  static async createMentions(
    commentId: string,
    taskId: string,
    mentionedUserIds: string[],
    mentioningUserId: string
  ): Promise<void> {
    try {
      const mentions: TaskMentionInsert[] = mentionedUserIds.map(userId => ({
        task_id: taskId,
        comment_id: commentId,
        mentioned_user_id: userId,
        mentioning_user_id: mentioningUserId
      }))

      await supabase
        .from('task_mentions')
        .insert(mentions)
    } catch (error) {
      console.error('Error creating mentions:', error)
    }
  }

  static async getUserMentions(
    userId: string,
    page = 1,
    limit = 20,
    unreadOnly = false
  ): Promise<PaginatedResponse<TaskMentionWithUsers>> {
    try {
      const offset = (page - 1) * limit
      let query = supabase
        .from('task_mentions')
        .select(`
          *,
          mentioned_user:profiles!task_mentions_mentioned_user_id_fkey(*),
          mentioning_user:profiles!task_mentions_mentioning_user_id_fkey(*),
          comment:task_comments(
            *,
            user:profiles(*)
          )
        `, { count: 'exact' })
        .eq('mentioned_user_id', userId)
        .order('created_at', { ascending: false })

      if (unreadOnly) {
        query = query.eq('is_read', false)
      }

      const { data: mentions, error, count } = await query
        .range(offset, offset + limit - 1)

      if (error) throw error

      const totalPages = Math.ceil((count || 0) / limit)

      return {
        data: mentions || [],
        count: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error: any) {
      return {
        data: [],
        count: 0,
        page,
        limit,
        totalPages: 0
      }
    }
  }

  static async markMentionAsRead(mentionId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('task_mentions')
        .update({ is_read: true })
        .eq('id', mentionId)

      if (error) throw error

      return { message: 'Mention marked as read' }
    } catch (error: any) {
      return { error: error.message }
    }
  }

  static async markAllMentionsAsRead(userId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('task_mentions')
        .update({ is_read: true })
        .eq('mentioned_user_id', userId)
        .eq('is_read', false)

      if (error) throw error

      return { message: 'All mentions marked as read' }
    } catch (error: any) {
      return { error: error.message }
    }
  }

  // Activity operations
  static async logActivity(data: {
    task_id: string
    user_id: string
    action_type: string
    action_data?: any
  }): Promise<void> {
    try {
      await supabase
        .from('task_activity')
        .insert(data)
    } catch (error) {
      console.error('Error logging activity:', error)
    }
  }

  static async getTaskActivity(
    taskId: string,
    page = 1,
    limit = 50
  ): Promise<PaginatedResponse<TaskActivityWithUser>> {
    try {
      const offset = (page - 1) * limit

      const { data: activities, error, count } = await supabase
        .from('task_activity')
        .select(`
          *,
          user:profiles(*)
        `, { count: 'exact' })
        .eq('task_id', taskId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error

      const totalPages = Math.ceil((count || 0) / limit)

      return {
        data: activities || [],
        count: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error: any) {
      return {
        data: [],
        count: 0,
        page,
        limit,
        totalPages: 0
      }
    }
  }

  // Real-time subscriptions
  static subscribeToTaskComments(
    taskId: string,
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`task_comments:${taskId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_comments',
          filter: `task_id=eq.${taskId}`
        },
        callback
      )
      .subscribe()
  }

  static subscribeToTaskActivity(
    taskId: string,
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`task_activity:${taskId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_activity',
          filter: `task_id=eq.${taskId}`
        },
        callback
      )
      .subscribe()
  }

  static subscribeToUserMentions(
    userId: string,
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`user_mentions:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_mentions',
          filter: `mentioned_user_id=eq.${userId}`
        },
        callback
      )
      .subscribe()
  }

  // Utility functions
  static extractMentions(content: string): string[] {
    const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g
    const mentions: string[] = []
    let match

    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[2]) // Extract user ID from mention
    }

    return mentions
  }

  static formatMentionContent(content: string, users: { id: string; display_name: string }[]): string {
    let formattedContent = content
    
    users.forEach(user => {
      const mentionPattern = new RegExp(`@${user.display_name}`, 'g')
      formattedContent = formattedContent.replace(
        mentionPattern,
        `@[${user.display_name}](${user.id})`
      )
    })

    return formattedContent
  }
}