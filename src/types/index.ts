import type { Database } from './database'

// Database table types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Organization = Database['public']['Tables']['organizations']['Row']
export type Department = Database['public']['Tables']['departments']['Row']
export type Role = Database['public']['Tables']['roles']['Row']
export type Meeting = Database['public']['Tables']['meetings']['Row']
export type MeetingParticipant = Database['public']['Tables']['meeting_participants']['Row']
export type Invitation = Database['public']['Tables']['invitations']['Row']
export type Task = Database['public']['Tables']['tasks']['Row']
export type TaskComment = Database['public']['Tables']['task_comments']['Row']
export type TaskMention = Database['public']['Tables']['task_mentions']['Row']
export type TaskActivity = Database['public']['Tables']['task_activity']['Row']

// Insert types
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type OrganizationInsert = Database['public']['Tables']['organizations']['Insert']
export type DepartmentInsert = Database['public']['Tables']['departments']['Insert']
export type RoleInsert = Database['public']['Tables']['roles']['Insert']
export type MeetingInsert = Database['public']['Tables']['meetings']['Insert']
export type MeetingParticipantInsert = Database['public']['Tables']['meeting_participants']['Insert']
export type InvitationInsert = Database['public']['Tables']['invitations']['Insert']
export type TaskInsert = Database['public']['Tables']['tasks']['Insert']
export type TaskCommentInsert = Database['public']['Tables']['task_comments']['Insert']
export type TaskMentionInsert = Database['public']['Tables']['task_mentions']['Insert']
export type TaskActivityInsert = Database['public']['Tables']['task_activity']['Insert']

// Update types
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
export type OrganizationUpdate = Database['public']['Tables']['organizations']['Update']
export type DepartmentUpdate = Database['public']['Tables']['departments']['Update']
export type RoleUpdate = Database['public']['Tables']['roles']['Update']
export type MeetingUpdate = Database['public']['Tables']['meetings']['Update']
export type UpdateMeetingData = MeetingUpdate
export type MeetingParticipantUpdate = Database['public']['Tables']['meeting_participants']['Update']
export type InvitationUpdate = Database['public']['Tables']['invitations']['Update']
export type TaskUpdate = Database['public']['Tables']['tasks']['Update']
export type TaskCommentUpdate = Database['public']['Tables']['task_comments']['Update']
export type TaskMentionUpdate = Database['public']['Tables']['task_mentions']['Update']
export type TaskActivityUpdate = Database['public']['Tables']['task_activity']['Update']

// Subscription tiers
export type SubscriptionTier = 'free' | 'pro' | 'enterprise'

// Meeting status
export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
export type MeetingType = 'internal' | 'external' | 'public'

// Task status and priority
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

// Participant roles
export type ParticipantRole = 'host' | 'participant' | 'observer'

// Invitation status
export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'cancelled'

// Extended types with relations
export interface ProfileWithOrganization extends Profile {
  organization?: Organization
  department?: Department
  role?: Role
}

export interface MeetingWithParticipants extends Meeting {
  participants?: MeetingParticipant[]
  creator?: Profile
}

export interface OrganizationWithStats extends Organization {
  user_count?: number
  meeting_count?: number
  department_count?: number
}

export interface TaskWithAssignee extends Task {
  assignee?: Profile
  creator?: Profile
  meeting?: Meeting
}

export interface TaskCommentWithUser extends TaskComment {
  user?: Profile
  replies?: TaskCommentWithUser[]
}

export interface TaskWithCollaboration extends TaskWithAssignee {
  comments?: TaskCommentWithUser[]
  activity?: TaskActivityWithUser[]
  mentions?: TaskMention[]
  comment_count?: number
}

export interface TaskActivityWithUser extends TaskActivity {
  user?: Profile
}

export interface TaskMentionWithUsers extends TaskMention {
  mentioned_user?: Profile
  mentioning_user?: Profile
  comment?: TaskCommentWithUser
}

// Auth types
export interface AuthUser {
  id: string
  email: string
  profile?: Profile
}

export interface SignUpData {
  email: string
  password: string
  firstName: string
  lastName: string
}

export interface SignupData {
  email: string
  password: string
  confirmPassword: string
  firstName: string
  lastName: string
  jobTitle: string
  department: string
}

export interface SignInData {
  email: string
  password: string
}

// Organization setup
export interface OrganizationSetup {
  name: string
  slug: string
  description?: string
  website?: string
}

// Permission types
export interface Permission {
  resource: string
  actions: string[]
}

export interface RolePermissions {
  [key: string]: Permission
}

// API Response types
export interface ApiResponse<T = any> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
  totalPages: number
}

// Form types
export interface MeetingFormData {
  title: string
  description?: string
  scheduled_at?: string
  duration_minutes?: number
  meeting_type: MeetingType
  is_public: boolean
  participants?: string[]
}

export interface TaskFormData {
  title: string
  description?: string
  priority: TaskPriority
  assigned_to?: string
  due_date?: string
  meeting_id?: string
}

export interface InvitationFormData {
  email: string
  role_id?: string
  department_id?: string
}

// Settings types
export interface OrganizationSettings {
  general: {
    timezone: string
    language: string
    date_format: string
    time_format: string
  }
  security: {
    password_policy: {
      min_length: number
      require_uppercase: boolean
      require_lowercase: boolean
      require_numbers: boolean
      require_symbols: boolean
    }
    session_timeout: number
    mfa_required: boolean
    allowed_domains: string[]
  }
  features: {
    public_meetings: boolean
    recording_enabled: boolean
    transcription_enabled: boolean
    ai_summaries: boolean
    task_management: boolean
    chat_enabled: boolean
  }
}

export interface UserPreferences {
  timezone: string
  language: string
  notifications: {
    email: boolean
    push: boolean
    meeting_reminders: boolean
    task_assignments: boolean
    mentions: boolean
  }
  display: {
    theme: 'light' | 'dark' | 'system'
    compact_mode: boolean
    sidebar_collapsed: boolean
  }
}

// Error types
export interface AppError {
  code: string
  message: string
  details?: any
}

// Navigation types
export interface NavItem {
  label: string
  href: string
  icon?: string
  badge?: string | number
  children?: NavItem[]
}

// File upload types
export interface FileUpload {
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  url?: string
  error?: string
}

// Chat types (for future implementation)
export interface ChatMessage {
  id: string
  content: string
  sender_id: string
  sender?: Profile
  created_at: string
  edited_at?: string
  reply_to?: string
}

export interface ChatRoom {
  id: string
  name: string
  type: 'direct' | 'group' | 'meeting'
  participants: string[]
  last_message?: ChatMessage
  created_at: string
  updated_at: string
}

// Form data types
export interface CreateMeetingData {
  title: string
  description?: string
  start_time: string
  end_time: string
  meeting_type: MeetingType
  is_public: boolean
  max_participants?: number
  department_id?: string
  participants?: string[]
}