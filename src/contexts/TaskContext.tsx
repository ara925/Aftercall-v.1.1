import React, { createContext, useContext, useState, ReactNode } from 'react'
import { TaskService } from '../services/task'
import { useAuth } from './AuthContext'
import type { 
  Task, 
  CreateTaskData,
  UpdateTaskData,
  TaskStats,
  TaskFilters,
  ApiResponse,
  PaginatedResponse
} from '../types'

interface TaskContextType {
  // Task data
  tasks: Task[]
  userTasks: Task[]
  meetingTasks: Task[]
  overdueTasks: Task[]
  currentTask: Task | null
  stats: TaskStats | null
  loading: boolean
  isLoading: boolean
  error: string | null
  
  // Task CRUD operations
  createTask: (data: CreateTaskData) => Promise<ApiResponse<Task>>
  getTask: (id: string) => Promise<ApiResponse<Task>>
  updateTask: (id: string, data: UpdateTaskData) => Promise<ApiResponse>
  deleteTask: (id: string) => Promise<ApiResponse>
  
  // Task list operations
  getTasks: (page?: number, limit?: number, filters?: TaskFilters) => Promise<PaginatedResponse<Task>>
  getUserTasks: (userId: string, page?: number, limit?: number, filters?: TaskFilters) => Promise<PaginatedResponse<Task>>
  getMeetingTasks: (meetingId: string, page?: number, limit?: number) => Promise<PaginatedResponse<Task>>
  getOverdueTasks: (page?: number, limit?: number) => Promise<PaginatedResponse<Task>>
  refreshTasks: () => Promise<void>
  
  // Task status operations
  markComplete: (id: string) => Promise<ApiResponse>
  markIncomplete: (id: string) => Promise<ApiResponse>
  markTaskComplete: (id: string) => Promise<ApiResponse>
  assignTask: (id: string, userId: string) => Promise<ApiResponse>
  unassignTask: (id: string) => Promise<ApiResponse>
  
  // Bulk operations
  bulkUpdateStatus: (taskIds: string[], status: string) => Promise<ApiResponse>
  bulkAssign: (taskIds: string[], userId: string) => Promise<ApiResponse>
  bulkDelete: (taskIds: string[]) => Promise<ApiResponse>
  
  // Statistics
  getTaskStats: (userId?: string) => Promise<ApiResponse<TaskStats>>
  refreshStats: () => Promise<void>
  
  // Utility methods
  getTaskById: (id: string) => Task | undefined
  getTasksByStatus: (status: string) => Task[]
  getTasksByPriority: (priority: string) => Task[]
  getTasksByAssignee: (userId: string) => Task[]
  getCompletedTasks: () => Task[]
  getPendingTasks: () => Task[]
  getHighPriorityTasks: () => Task[]
}

export const TaskContext = createContext<TaskContextType | undefined>(undefined)

interface TaskProviderProps {
  children: ReactNode
}

export function TaskProvider({ children }: TaskProviderProps) {
  const { user, organization } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [userTasks, setUserTasks] = useState<Task[]>([])
  const [meetingTasks, setMeetingTasks] = useState<Task[]>([])
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([])
  const [currentTask, setCurrentTask] = useState<Task | null>(null)
  const [stats, setStats] = useState<TaskStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createTask = async (data: CreateTaskData): Promise<ApiResponse<Task>> => {
    if (!organization) {
      return { error: 'No organization context' }
    }

    setLoading(true)
    try {
      const result = await TaskService.createTask({
        ...data,
        organization_id: organization.id,
        created_by: user?.id || ''
      })
      
      if (result.data) {
        setTasks(prev => [result.data!, ...prev])
        
        // Update user tasks if assigned to current user
        if (result.data.assigned_to === user?.id) {
          setUserTasks(prev => [result.data!, ...prev])
        }
        
        // Update meeting tasks if associated with a meeting
        if (result.data.meeting_id) {
          setMeetingTasks(prev => [result.data!, ...prev])
        }
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getTask = async (id: string): Promise<ApiResponse<Task>> => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await TaskService.getTask(id)
      
      if (result.data) {
        setCurrentTask(result.data)
        // Update task in all relevant lists
        const updateTaskInList = (prev: Task[]) => 
          prev.map(task => task.id === id ? result.data! : task)
        
        setTasks(updateTaskInList)
        setUserTasks(updateTaskInList)
        setMeetingTasks(updateTaskInList)
        setOverdueTasks(updateTaskInList)
      } else if (result.error) {
        setError(result.error)
      }
      
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch task'
      setError(errorMessage)
      return { error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const updateTask = async (id: string, data: UpdateTaskData): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await TaskService.updateTask(id, data)
      
      if (result.message) {
        const updateTaskInList = (prev: Task[]) => 
          prev.map(task => task.id === id ? { ...task, ...data } : task)
        
        setTasks(updateTaskInList)
        setUserTasks(updateTaskInList)
        setMeetingTasks(updateTaskInList)
        setOverdueTasks(updateTaskInList)
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const deleteTask = async (id: string): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await TaskService.deleteTask(id)
      
      if (result.message) {
        const removeTaskFromList = (prev: Task[]) => 
          prev.filter(task => task.id !== id)
        
        setTasks(removeTaskFromList)
        setUserTasks(removeTaskFromList)
        setMeetingTasks(removeTaskFromList)
        setOverdueTasks(removeTaskFromList)
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getTasks = async (page = 1, limit = 20, filters?: TaskFilters): Promise<PaginatedResponse<Task>> => {
    if (!organization) {
      return { data: [], total: 0, page, limit, totalPages: 0 }
    }

    setLoading(true)
    try {
      const result = await TaskService.getTasks(organization.id, page, limit, filters)
      
      if (page === 1) {
        setTasks(result.data || [])
      } else {
        setTasks(prev => [...prev, ...(result.data || [])])
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getUserTasks = async (userId: string, page = 1, limit = 20, filters?: TaskFilters): Promise<PaginatedResponse<Task>> => {
    setLoading(true)
    try {
      const result = await TaskService.getUserTasks(userId, page, limit, filters)
      
      if (page === 1) {
        setUserTasks(result.data || [])
      } else {
        setUserTasks(prev => [...prev, ...(result.data || [])])
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getMeetingTasks = async (meetingId: string, page = 1, limit = 20): Promise<PaginatedResponse<Task>> => {
    setLoading(true)
    try {
      const result = await TaskService.getMeetingTasks(meetingId, page, limit)
      
      if (page === 1) {
        setMeetingTasks(result.data || [])
      } else {
        setMeetingTasks(prev => [...prev, ...(result.data || [])])
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getOverdueTasks = async (page = 1, limit = 20): Promise<PaginatedResponse<Task>> => {
    if (!organization) {
      return { data: [], total: 0, page, limit, totalPages: 0 }
    }

    setLoading(true)
    try {
      const result = await TaskService.getOverdueTasks(organization.id, page, limit)
      
      if (page === 1) {
        setOverdueTasks(result.data || [])
      } else {
        setOverdueTasks(prev => [...prev, ...(result.data || [])])
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const refreshTasks = async (): Promise<void> => {
    await getTasks(1, 20)
    if (user) {
      await getUserTasks(user.id, 1, 20)
    }
    await getOverdueTasks(1, 20)
  }

  const markComplete = async (id: string): Promise<ApiResponse> => {
    return await TaskService.markComplete(id)
  }

  const markIncomplete = async (id: string): Promise<ApiResponse> => {
    return await updateTask(id, { status: 'pending' })
  }

  const assignTask = async (id: string, userId: string): Promise<ApiResponse> => {
    const result = await TaskService.assignTask(id, userId)
    
    if (result.message) {
      await updateTask(id, { assigned_to: userId })
    }
    
    return result
  }

  const unassignTask = async (id: string): Promise<ApiResponse> => {
    return await updateTask(id, { assigned_to: null })
  }

  const bulkUpdateStatus = async (taskIds: string[], status: string): Promise<ApiResponse> => {
    const result = await TaskService.bulkUpdateStatus(taskIds, status)
    
    if (result.message) {
      const updateTasksInList = (prev: Task[]) => 
        prev.map(task => 
          taskIds.includes(task.id) 
            ? { ...task, status } 
            : task
        )
      
      setTasks(updateTasksInList)
      setUserTasks(updateTasksInList)
      setMeetingTasks(updateTasksInList)
      setOverdueTasks(updateTasksInList)
    }
    
    return result
  }

  const bulkAssign = async (taskIds: string[], userId: string): Promise<ApiResponse> => {
    const result = await TaskService.bulkUpdateStatus(taskIds, undefined, userId)
    
    if (result.message) {
      const updateTasksInList = (prev: Task[]) => 
        prev.map(task => 
          taskIds.includes(task.id) 
            ? { ...task, assigned_to: userId } 
            : task
        )
      
      setTasks(updateTasksInList)
      setUserTasks(updateTasksInList)
      setMeetingTasks(updateTasksInList)
      setOverdueTasks(updateTasksInList)
    }
    
    return result
  }

  const bulkDelete = async (taskIds: string[]): Promise<ApiResponse> => {
    setLoading(true)
    try {
      // Delete tasks one by one (could be optimized with a bulk delete API)
      const results = await Promise.all(
        taskIds.map(id => TaskService.deleteTask(id))
      )
      
      const hasErrors = results.some(result => result.error)
      
      if (!hasErrors) {
        const removeTasksFromList = (prev: Task[]) => 
          prev.filter(task => !taskIds.includes(task.id))
        
        setTasks(removeTasksFromList)
        setUserTasks(removeTasksFromList)
        setMeetingTasks(removeTasksFromList)
        setOverdueTasks(removeTasksFromList)
        
        return { message: 'Tasks deleted successfully' }
      } else {
        return { error: 'Some tasks could not be deleted' }
      }
    } finally {
      setLoading(false)
    }
  }

  const getTaskStats = async (userId?: string): Promise<ApiResponse<TaskStats>> => {
    const result = await TaskService.getTaskStats(userId)
    
    if (result.data) {
      setStats(result.data)
    }
    
    return result
  }

  const refreshStats = async (): Promise<void> => {
    if (user) {
      await getTaskStats(user.id)
    }
  }

  const getTaskById = (id: string): Task | undefined => {
    return tasks.find(task => task.id === id)
  }

  const getTasksByStatus = (status: string): Task[] => {
    return tasks.filter(task => task.status === status)
  }

  const getTasksByPriority = (priority: string): Task[] => {
    return tasks.filter(task => task.priority === priority)
  }

  const getTasksByAssignee = (userId: string): Task[] => {
    return tasks.filter(task => task.assigned_to === userId)
  }

  const getCompletedTasks = (): Task[] => {
    return tasks.filter(task => task.status === 'completed')
  }

  const getPendingTasks = (): Task[] => {
    return tasks.filter(task => task.status === 'pending')
  }

  const getHighPriorityTasks = (): Task[] => {
    return tasks.filter(task => task.priority === 'high')
  }

  const markTaskComplete = async (id: string): Promise<ApiResponse> => {
    return markComplete(id)
  }

  const value: TaskContextType = {
    // Task data
    tasks,
    userTasks,
    meetingTasks,
    overdueTasks,
    currentTask,
    stats,
    loading,
    isLoading,
    error,
    
    // Task CRUD operations
    createTask,
    getTask,
    updateTask,
    deleteTask,
    
    // Task list operations
    getTasks,
    getUserTasks,
    getMeetingTasks,
    getOverdueTasks,
    refreshTasks,
    
    // Task status operations
    markComplete,
    markIncomplete,
    markTaskComplete,
    assignTask,
    unassignTask,
    
    // Bulk operations
    bulkUpdateStatus,
    bulkAssign,
    bulkDelete,
    
    // Statistics
    getTaskStats,
    refreshStats,
    
    // Utility methods
    getTaskById,
    getTasksByStatus,
    getTasksByPriority,
    getTasksByAssignee,
    getCompletedTasks,
    getPendingTasks,
    getHighPriorityTasks
  }

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  )
}

export function useTask(): TaskContextType {
  const context = useContext(TaskContext)
  if (context === undefined) {
    throw new Error('useTask must be used within a TaskProvider')
  }
  return context
}

// Hook for user-specific task operations
export function useUserTasks() {
  const { 
    userTasks, 
    getUserTasks, 
    stats, 
    getTaskStats,
    getTasksByAssignee,
    getCompletedTasks,
    getPendingTasks,
    getHighPriorityTasks
  } = useTask()
  
  return {
    userTasks,
    getUserTasks,
    stats,
    getTaskStats,
    getTasksByAssignee,
    getCompletedTasks,
    getPendingTasks,
    getHighPriorityTasks
  }
}

// Hook for meeting-specific task operations
export function useMeetingTasks() {
  const { 
    meetingTasks, 
    getMeetingTasks, 
    createTask,
    updateTask,
    deleteTask
  } = useTask()
  
  return {
    meetingTasks,
    getMeetingTasks,
    createTask,
    updateTask,
    deleteTask
  }
}

// Hook for task management operations
export function useTaskManagement() {
  const { 
    tasks,
    overdueTasks,
    bulkUpdateStatus,
    bulkAssign,
    bulkDelete,
    markComplete,
    markIncomplete,
    assignTask,
    unassignTask
  } = useTask()
  
  return {
    tasks,
    overdueTasks,
    bulkUpdateStatus,
    bulkAssign,
    bulkDelete,
    markComplete,
    markIncomplete,
    assignTask,
    unassignTask
  }
}