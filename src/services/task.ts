import { supabase, handleSupabaseError } from '../lib/supabase'
import type { 
  Task, 
  TaskInsert, 
  TaskUpdate,
  TaskWithAssignee,
  TaskFormData,
  ApiResponse,
  PaginatedResponse
} from '../types'

export class TaskService {
  /**
   * Create a new task
   */
  static async createTask(
    orgId: string,
    userId: string,
    taskData: TaskFormData
  ): Promise<ApiResponse<Task>> {
    try {
      const { title, description, assigned_to, due_date, priority, meeting_id } = taskData

      const { data: task, error } = await supabase
        .from('tasks')
        .insert({
          organization_id: orgId,
          title,
          description,
          assigned_to,
          due_date,
          priority: priority || 'medium',
          status: 'pending',
          meeting_id,
          created_by: userId
        })
        .select()
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return {
        data: task,
        message: 'Task created successfully'
      }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get task by ID
   */
  static async getTask(taskId: string): Promise<ApiResponse<TaskWithAssignee>> {
    try {
      const { data: task, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url,
            email
          ),
          creator:profiles!tasks_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          meeting:meetings(
            id,
            title,
            scheduled_at
          )
        `)
        .eq('id', taskId)
        .single()

      if (error) {
        return handleSupabaseError(error)
      }

      return { data: task }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get organization tasks with pagination and filters
   */
  static async getTasks(
    orgId: string,
    page: number = 1,
    limit: number = 20,
    filters?: {
      status?: string
      priority?: string
      assigned_to?: string
      created_by?: string
      meeting_id?: string
      search?: string
      due_date_from?: string
      due_date_to?: string
    }
  ): Promise<ApiResponse<PaginatedResponse<TaskWithAssignee>>> {
    try {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          creator:profiles!tasks_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          meeting:meetings(
            id,
            title
          )
        `, { count: 'exact' })
        .eq('organization_id', orgId)

      // Apply filters
      if (filters?.status) {
        query = query.eq('status', filters.status)
      }
      if (filters?.priority) {
        query = query.eq('priority', filters.priority)
      }
      if (filters?.assigned_to) {
        query = query.eq('assigned_to', filters.assigned_to)
      }
      if (filters?.created_by) {
        query = query.eq('created_by', filters.created_by)
      }
      if (filters?.meeting_id) {
        query = query.eq('meeting_id', filters.meeting_id)
      }
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
      }
      if (filters?.due_date_from) {
        query = query.gte('due_date', filters.due_date_from)
      }
      if (filters?.due_date_to) {
        query = query.lte('due_date', filters.due_date_to)
      }

      // Apply pagination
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
   * Get user's assigned tasks
   */
  static async getUserTasks(
    userId: string,
    status?: string,
    limit: number = 10
  ): Promise<ApiResponse<TaskWithAssignee[]>> {
    try {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          creator:profiles!tasks_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          meeting:meetings(
            id,
            title,
            scheduled_at
          )
        `)
        .eq('assigned_to', userId)

      if (status) {
        query = query.eq('status', status)
      }

      const { data, error } = await query
        .order('due_date', { ascending: true, nullsLast: true })
        .order('created_at', { ascending: false })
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
   * Get tasks for a specific meeting
   */
  static async getMeetingTasks(meetingId: string): Promise<ApiResponse<TaskWithAssignee[]>> {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          creator:profiles!tasks_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .eq('meeting_id', meetingId)
        .order('created_at', { ascending: false })

      if (error) {
        return handleSupabaseError(error)
      }

      return { data: data || [] }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Update task
   */
  static async updateTask(
    taskId: string,
    updates: TaskUpdate
  ): Promise<ApiResponse> {
    try {
      const updateData: any = {
        ...updates,
        updated_at: new Date().toISOString()
      }

      // Set completed_at when status changes to completed
      if (updates.status === 'completed') {
        updateData.completed_at = new Date().toISOString()
      } else if (updates.status && updates.status !== 'completed') {
        updateData.completed_at = null
      }

      const { error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', taskId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Task updated successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Delete task
   */
  static async deleteTask(taskId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Task deleted successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Mark task as completed
   */
  static async completeTask(taskId: string): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', taskId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Task marked as completed' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Assign task to user
   */
  static async assignTask(
    taskId: string,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          assigned_to: userId,
          updated_at: new Date().toISOString()
        })
        .eq('id', taskId)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: 'Task assigned successfully' }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get task statistics for organization
   */
  static async getTaskStats(orgId: string): Promise<ApiResponse<{
    total: number
    pending: number
    in_progress: number
    completed: number
    overdue: number
  }>> {
    try {
      const { data: allTasks, error: allError } = await supabase
        .from('tasks')
        .select('status, due_date')
        .eq('organization_id', orgId)

      if (allError) {
        return handleSupabaseError(allError)
      }

      const now = new Date()
      const stats = {
        total: allTasks?.length || 0,
        pending: 0,
        in_progress: 0,
        completed: 0,
        overdue: 0
      }

      allTasks?.forEach(task => {
        switch (task.status) {
          case 'pending':
            stats.pending++
            break
          case 'in_progress':
            stats.in_progress++
            break
          case 'completed':
            stats.completed++
            break
        }

        // Check if overdue
        if (task.due_date && new Date(task.due_date) < now && task.status !== 'completed') {
          stats.overdue++
        }
      })

      return { data: stats }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Get overdue tasks for organization
   */
  static async getOverdueTasks(orgId: string): Promise<ApiResponse<TaskWithAssignee[]>> {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          creator:profiles!tasks_created_by_fkey(
            id,
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .eq('organization_id', orgId)
        .neq('status', 'completed')
        .lt('due_date', new Date().toISOString())
        .order('due_date', { ascending: true })

      if (error) {
        return handleSupabaseError(error)
      }

      return { data: data || [] }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }

  /**
   * Bulk update task status
   */
  static async bulkUpdateStatus(
    taskIds: string[],
    status: string
  ): Promise<ApiResponse> {
    try {
      const updateData: any = {
        status,
        updated_at: new Date().toISOString()
      }

      if (status === 'completed') {
        updateData.completed_at = new Date().toISOString()
      }

      const { error } = await supabase
        .from('tasks')
        .update(updateData)
        .in('id', taskIds)

      if (error) {
        return handleSupabaseError(error)
      }

      return { message: `${taskIds.length} tasks updated successfully` }
    } catch (error) {
      return handleSupabaseError(error)
    }
  }
}