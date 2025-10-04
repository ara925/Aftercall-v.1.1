export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          first_name: string | null
          last_name: string | null
          display_name: string | null
          avatar_url: string | null
          timezone: string | null
          language: string | null
          organization_id: string | null
          department_id: string | null
          role_id: string | null
          subscription_tier: 'free' | 'pro' | 'enterprise'
          is_active: boolean
          last_seen_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          first_name?: string | null
          last_name?: string | null
          display_name?: string | null
          avatar_url?: string | null
          timezone?: string | null
          language?: string | null
          organization_id?: string | null
          department_id?: string | null
          role_id?: string | null
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          is_active?: boolean
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          first_name?: string | null
          last_name?: string | null
          display_name?: string | null
          avatar_url?: string | null
          timezone?: string | null
          language?: string | null
          organization_id?: string | null
          department_id?: string | null
          role_id?: string | null
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          is_active?: boolean
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      organizations: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          logo_url: string | null
          website: string | null
          subscription_tier: 'free' | 'pro' | 'enterprise'
          max_users: number | null
          settings: Json | null
          security_policies: Json | null
          branding: Json | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          logo_url?: string | null
          website?: string | null
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          max_users?: number | null
          settings?: Json | null
          security_policies?: Json | null
          branding?: Json | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          logo_url?: string | null
          website?: string | null
          subscription_tier?: 'free' | 'pro' | 'enterprise'
          max_users?: number | null
          settings?: Json | null
          security_policies?: Json | null
          branding?: Json | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      departments: {
        Row: {
          id: string
          organization_id: string
          name: string
          description: string | null
          parent_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          name: string
          description?: string | null
          parent_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          name?: string
          description?: string | null
          parent_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      roles: {
        Row: {
          id: string
          organization_id: string
          name: string
          description: string | null
          permissions: Json
          is_system_role: boolean
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          name: string
          description?: string | null
          permissions: Json
          is_system_role?: boolean
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          name?: string
          description?: string | null
          permissions?: Json
          is_system_role?: boolean
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      meetings: {
        Row: {
          id: string
          organization_id: string
          title: string
          description: string | null
          scheduled_at: string | null
          duration_minutes: number | null
          status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
          meeting_type: 'internal' | 'external' | 'public'
          recording_url: string | null
          recording_size: number | null
          transcript: string | null
          summary: string | null
          action_items: Json | null
          metadata: Json | null
          is_public: boolean
          public_access_token: string | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          title: string
          description?: string | null
          scheduled_at?: string | null
          duration_minutes?: number | null
          status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
          meeting_type?: 'internal' | 'external' | 'public'
          recording_url?: string | null
          recording_size?: number | null
          transcript?: string | null
          summary?: string | null
          action_items?: Json | null
          metadata?: Json | null
          is_public?: boolean
          public_access_token?: string | null
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          title?: string
          description?: string | null
          scheduled_at?: string | null
          duration_minutes?: number | null
          status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
          meeting_type?: 'internal' | 'external' | 'public'
          recording_url?: string | null
          recording_size?: number | null
          transcript?: string | null
          summary?: string | null
          action_items?: Json | null
          metadata?: Json | null
          is_public?: boolean
          public_access_token?: string | null
          created_by?: string
          created_at?: string
          updated_at?: string
        }
      }
      meeting_participants: {
        Row: {
          id: string
          meeting_id: string
          user_id: string | null
          email: string | null
          name: string | null
          role: 'host' | 'participant' | 'observer'
          joined_at: string | null
          left_at: string | null
          duration_minutes: number | null
          created_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          user_id?: string | null
          email?: string | null
          name?: string | null
          role?: 'host' | 'participant' | 'observer'
          joined_at?: string | null
          left_at?: string | null
          duration_minutes?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          meeting_id?: string
          user_id?: string | null
          email?: string | null
          name?: string | null
          role?: 'host' | 'participant' | 'observer'
          joined_at?: string | null
          left_at?: string | null
          duration_minutes?: number | null
          created_at?: string
        }
      }
      invitations: {
        Row: {
          id: string
          organization_id: string
          email: string
          role_id: string | null
          department_id: string | null
          invited_by: string
          token: string
          status: 'pending' | 'accepted' | 'expired' | 'cancelled'
          expires_at: string
          accepted_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          email: string
          role_id?: string | null
          department_id?: string | null
          invited_by: string
          token: string
          status?: 'pending' | 'accepted' | 'expired' | 'cancelled'
          expires_at: string
          accepted_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          email?: string
          role_id?: string | null
          department_id?: string | null
          invited_by?: string
          token?: string
          status?: 'pending' | 'accepted' | 'expired' | 'cancelled'
          expires_at?: string
          accepted_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          organization_id: string
          meeting_id: string | null
          title: string
          description: string | null
          status: 'todo' | 'in_progress' | 'completed' | 'cancelled'
          priority: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to: string | null
          created_by: string
          due_date: string | null
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          meeting_id?: string | null
          title: string
          description?: string | null
          status?: 'todo' | 'in_progress' | 'completed' | 'cancelled'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to?: string | null
          created_by: string
          due_date?: string | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          meeting_id?: string | null
          title?: string
          description?: string | null
          status?: 'todo' | 'in_progress' | 'completed' | 'cancelled'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to?: string | null
          created_by?: string
          due_date?: string | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      task_comments: {
        Row: {
          id: string
          task_id: string
          user_id: string
          content: string
          mentions: Json
          reply_to: string | null
          is_edited: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          task_id: string
          user_id: string
          content: string
          mentions?: Json
          reply_to?: string | null
          is_edited?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          task_id?: string
          user_id?: string
          content?: string
          mentions?: Json
          reply_to?: string | null
          is_edited?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      task_mentions: {
        Row: {
          id: string
          task_id: string
          comment_id: string | null
          mentioned_user_id: string
          mentioning_user_id: string
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          task_id: string
          comment_id?: string | null
          mentioned_user_id: string
          mentioning_user_id: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          task_id?: string
          comment_id?: string | null
          mentioned_user_id?: string
          mentioning_user_id?: string
          is_read?: boolean
          created_at?: string
        }
      }
      task_activity: {
        Row: {
          id: string
          task_id: string
          user_id: string
          action_type: string
          action_data: Json
          created_at: string
        }
        Insert: {
          id?: string
          task_id: string
          user_id: string
          action_type: string
          action_data?: Json
          created_at?: string
        }
        Update: {
          id?: string
          task_id?: string
          user_id?: string
          action_type?: string
          action_data?: Json
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Explicit export for better compatibility
export type { Database };