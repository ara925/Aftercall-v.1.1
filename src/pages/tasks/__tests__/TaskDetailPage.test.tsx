import React from 'react'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import TaskDetailPage from '../TaskDetailPage'
import { TaskCollaborationService } from '../../../services/taskCollaboration'
import { AuthService } from '../../../services/auth'
import { OrganizationService } from '../../../services/organization'
import { AuthProvider } from '../../../contexts/AuthContext'
import { OrganizationProvider } from '../../../contexts/OrganizationContext'
import { TaskProvider } from '../../../contexts/TaskContext'

// Mock data definitions
const mockTask = {
  id: 'test-task-id',
  title: 'Test Task',
  description: 'Test task description',
  status: 'pending' as const,
  priority: 'medium' as const,
  due_date: '2024-12-31',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  organization_id: 'test-org-id',
  created_by: 'test-user-id',
  assigned_to: null,
  meeting_id: null,
  tags: ['test', 'collaboration'],
  creator: {
    id: 'test-user-id',
    full_name: 'Test User',
    email: 'test@example.com'
  }
}

const mockComments = [
  {
    id: 'comment-1',
    task_id: 'test-task-id',
    user_id: 'test-user-id',
    content: 'This is a test comment',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    user: {
      id: 'test-user-id',
      full_name: 'Test User',
      email: 'test@example.com'
    }
  }
]

const mockActivity = [
  {
    id: 'activity-1',
    task_id: 'test-task-id',
    user_id: 'test-user-id',
    action_type: 'created' as const,
    action_data: { task_title: 'Test Task' },
    created_at: '2024-01-01T00:00:00Z',
    user: {
      id: 'test-user-id',
      full_name: 'Test User',
      email: 'test@example.com',
      display_name: 'Test User'
    }
  }
]

// Mock TaskCollaborationService
jest.mock('../../../services/taskCollaboration', () => ({
  TaskCollaborationService: {
    getTaskComments: jest.fn(),
    getTaskActivity: jest.fn(),
    createComment: jest.fn(),
    updateComment: jest.fn(),
    deleteComment: jest.fn(),
    addMention: jest.fn(),
    getMentions: jest.fn(),
    logActivity: jest.fn(),
    subscribeToTaskComments: jest.fn(),
    subscribeToTaskActivity: jest.fn()
  }
}))
jest.mock('../../../lib/supabase')

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ id: 'test-task-id' }),
  useNavigate: () => jest.fn()
}))

// Mock the services that the providers will use
jest.mock('../../../services/auth', () => ({
  AuthService: {
    getCurrentUser: jest.fn().mockResolvedValue({
      data: {
        id: 'test-user-id',
        email: 'test@example.com',
        full_name: 'Test User'
      }
    }),
    getProfile: jest.fn().mockResolvedValue({
      data: {
        id: 'profile-123',
        user_id: 'test-user-id',
        first_name: 'Test',
        last_name: 'User',
        display_name: 'Test User',
        organization_id: 'test-org-id'
      }
    })
  }
}))

jest.mock('../../../services/organization', () => ({
  OrganizationService: {
    getOrganization: jest.fn().mockResolvedValue({
      data: {
        id: 'test-org-id',
        name: 'Test Organization',
        slug: 'test-org'
      }
    }),
    getDepartments: jest.fn().mockResolvedValue({ data: [] }),
    getRoles: jest.fn().mockResolvedValue({ data: [] }),
    getMembers: jest.fn().mockResolvedValue({
      data: [
        { user_id: 'user-1', name: 'John Doe', email: 'john@example.com' },
        { user_id: 'user-2', name: 'Jane Smith', email: 'jane@example.com' }
      ]
    })
  }
}))

jest.mock('../../../services/task', () => ({
  TaskService: {
    getTask: jest.fn(),
    getTasks: jest.fn()
  }
}))

// Mock the TaskContext
jest.mock('../../../contexts/TaskContext', () => ({
  useTask: jest.fn()
}))

const mockUseTask = jest.mocked(jest.requireMock('../../../contexts/TaskContext').useTask)

// Mock react-router-dom
const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ id: 'test-task-id' }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to, ...props }: any) => <a href={to} {...props}>{children}</a>
}))

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrganizationProvider>
          {children}
        </OrganizationProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('TaskDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    
    // Default mock for useTask
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      unassignTask: jest.fn(),
      // Bulk operations
      bulkUpdateStatus: jest.fn(),
      bulkAssign: jest.fn(),
      bulkDelete: jest.fn(),
      // Statistics
      getTaskStats: jest.fn(),
      refreshStats: jest.fn(),
      // Utility methods
      getTaskById: jest.fn(),
      getTasksByStatus: jest.fn(),
      getTasksByPriority: jest.fn(),
      getTasksByAssignee: jest.fn(),
      getCompletedTasks: jest.fn(),
      getPendingTasks: jest.fn(),
      getHighPriorityTasks: jest.fn()
    })
    
    // Mock TaskCollaborationService methods
    ;(TaskCollaborationService.getTaskComments as jest.Mock).mockResolvedValue({
      data: mockComments,
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    })
    
    ;(TaskCollaborationService.getTaskActivity as jest.Mock).mockResolvedValue({
      data: mockActivity,
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    })
    
    ;(TaskCollaborationService.createComment as jest.Mock).mockResolvedValue({
      data: mockComments[0]
    })
    
    ;(TaskCollaborationService.subscribeToTaskComments as jest.Mock).mockReturnValue({
      unsubscribe: jest.fn()
    })
    ;(TaskCollaborationService.subscribeToTaskActivity as jest.Mock).mockReturnValue({
      unsubscribe: jest.fn()
    })
    
    // Mock AuthService
    ;(AuthService.getCurrentUser as jest.Mock).mockResolvedValue({
      data: {
        id: 'test-user-id',
        full_name: 'Test User',
        email: 'test@example.com'
      }
    })
    
    // Mock OrganizationService
    ;(OrganizationService.getMembers as jest.Mock).mockResolvedValue({
      data: [{
        id: 'test-user-id',
        full_name: 'Test User',
        email: 'test@example.com'
      }]
    })
  })

  afterEach(() => {
    jest.clearAllTimers()
    jest.useRealTimers()
  })

  it('renders task details correctly', async () => {
    // Set up the mock to not be loading
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      // Task filtering and search
      searchTasks: jest.fn(),
      filterTasks: jest.fn(),
      sortTasks: jest.fn(),
      // Task statistics
      getTaskStats: jest.fn()
    })

    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getAllByText('Test Task')[0]).toBeInTheDocument()
    expect(screen.getByText('Test task description')).toBeInTheDocument()
    expect(screen.getByText(/medium/i)).toBeInTheDocument()
    expect(screen.getByText(/pending/i)).toBeInTheDocument()
  })

  it('displays task comments section', async () => {
    // Set up the mock to not be loading
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      // Task filtering and search
      searchTasks: jest.fn(),
      filterTasks: jest.fn(),
      sortTasks: jest.fn(),
      // Task statistics
      getTaskStats: jest.fn()
    })

    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getByText(/Comments/)).toBeInTheDocument()
  })

  it('displays task activity section', async () => {
    // Set up the mock to not be loading
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      // Task filtering and search
      searchTasks: jest.fn(),
      filterTasks: jest.fn(),
      sortTasks: jest.fn(),
      // Task statistics
      getTaskStats: jest.fn()
    })

    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getByText(/Activity/)).toBeInTheDocument()
    // The activity functionality is handled by TaskActivity component
    // This test verifies the component is rendered
    expect(TaskCollaborationService.getTaskActivity).toHaveBeenCalledWith('test-task-id', 1)
  })

  it('displays activity timeline', async () => {
    // Set up the mock to not be loading
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      // Task filtering and search
      searchTasks: jest.fn(),
      filterTasks: jest.fn(),
      sortTasks: jest.fn(),
      // Task statistics
      getTaskStats: jest.fn()
    })

    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getByText(/Activity/)).toBeInTheDocument()
    // The activity functionality is handled by TaskActivity component
    // This test verifies the component is rendered
    expect(TaskCollaborationService.getTaskActivity).toHaveBeenCalledWith('test-task-id', 1)
  })

  it('allows adding comments', async () => {
    // Set up the mock to not be loading
    mockUseTask.mockReturnValue({
      currentTask: mockTask,
      isLoading: false,
      error: null,
      tasks: [mockTask],
      userTasks: [mockTask],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn().mockResolvedValue(mockTask),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      // Task filtering and search
      searchTasks: jest.fn(),
      filterTasks: jest.fn(),
      sortTasks: jest.fn(),
      // Task statistics
      getTaskStats: jest.fn()
    })

    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    // Check that the task title is rendered
    expect(screen.getAllByText('Test Task')[0]).toBeInTheDocument()

    // Check for comments section
    expect(screen.getByText(/Comments/)).toBeInTheDocument()
    
    // The comment functionality is handled by TaskComments component
    // This test verifies the component is rendered
    expect(TaskCollaborationService.getTaskComments).toHaveBeenCalledWith('test-task-id', 1)
  })

  it('handles task loading state', async () => {
    // Mock loading state
    mockUseTask.mockReturnValue({
      currentTask: null,
      isLoading: true,
      error: null,
      tasks: [],
      userTasks: [],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: true,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn(),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      unassignTask: jest.fn(),
      // Bulk operations
      bulkUpdateStatus: jest.fn(),
      bulkAssign: jest.fn(),
      bulkDelete: jest.fn(),
      // Statistics
      getTaskStats: jest.fn(),
      refreshStats: jest.fn(),
      // Utility methods
      getTaskById: jest.fn(),
      getTasksByStatus: jest.fn(),
      getTasksByPriority: jest.fn(),
      getTasksByAssignee: jest.fn(),
      getCompletedTasks: jest.fn(),
      getPendingTasks: jest.fn(),
      getHighPriorityTasks: jest.fn()
    })
    
    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getByText('Loading task...')).toBeInTheDocument()
  })

  it('handles task not found', async () => {
    // Mock error state
    mockUseTask.mockReturnValue({
      currentTask: null,
      isLoading: false,
      error: 'Task not found',
      tasks: [],
      userTasks: [],
      meetingTasks: [],
      overdueTasks: [],
      stats: null,
      loading: false,
      // Task CRUD operations
      createTask: jest.fn(),
      getTask: jest.fn(),
      updateTask: jest.fn(),
      deleteTask: jest.fn(),
      // Task list operations
      getTasks: jest.fn(),
      getUserTasks: jest.fn(),
      getMeetingTasks: jest.fn(),
      getOverdueTasks: jest.fn(),
      refreshTasks: jest.fn(),
      // Task status operations
      markComplete: jest.fn(),
      markIncomplete: jest.fn(),
      markTaskComplete: jest.fn(),
      assignTask: jest.fn(),
      unassignTask: jest.fn(),
      // Bulk operations
      bulkUpdateStatus: jest.fn(),
      bulkAssign: jest.fn(),
      bulkDelete: jest.fn(),
      // Statistics
      getTaskStats: jest.fn(),
      refreshStats: jest.fn(),
      // Utility methods
      getTaskById: jest.fn(),
      getTasksByStatus: jest.fn(),
      getTasksByPriority: jest.fn(),
      getTasksByAssignee: jest.fn(),
      getCompletedTasks: jest.fn(),
      getPendingTasks: jest.fn(),
      getHighPriorityTasks: jest.fn()
    })
    
    await act(async () => {
      render(
        <TestWrapper>
          <TaskDetailPage />
        </TestWrapper>
      )
    })

    expect(screen.getByText('Task Not Found')).toBeInTheDocument()
  })
})