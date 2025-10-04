import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AuthService } from '../services/auth'
import type { Profile, Organization, ApiResponse, SignupData } from '../types'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  organization: Organization | null
  loading: boolean
  connectionError: string | null
  
  // Auth methods
  signUp: (data: SignupData) => Promise<ApiResponse>
  signIn: (email: string, password: string) => Promise<ApiResponse>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<ApiResponse>
  updatePassword: (newPassword: string) => Promise<ApiResponse>
  updateProfile: (data: Partial<Profile>) => Promise<ApiResponse>
  
  // Organization methods
  refreshOrganization: () => Promise<void>
  
  // Utility methods
  reloadProfile: () => Promise<void>
  hasPermission: (permission: string) => boolean
  isAdmin: () => boolean
  isMember: () => boolean
  clearConnectionError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export { AuthContext }

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  
  console.log('AuthProvider render - loading:', loading, 'user:', user?.id, 'profile:', profile?.id)

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      console.log('Getting initial session...')
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession()
        console.log('Initial session result:', initialSession?.user?.id || 'no session')
        
        if (initialSession) {
          setSession(initialSession)
          setUser(initialSession.user)
          console.log('Loading user data for:', initialSession.user.id)
          await loadUserData(initialSession.user.id)
        } else {
          console.log('No initial session found')
        }
      } catch (error) {
        console.error('Error getting initial session:', error)
      } finally {
        console.log('Setting loading to false')
        setLoading(false)
      }
    }

    getInitialSession()
    
    // Fallback timeout to ensure loading is never stuck
    const fallbackTimeout = setTimeout(() => {
      console.warn('Auth initialization timeout, setting loading to false')
      setLoading(false)
    }, 8000)

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id)
        
        setSession(session)
        setUser(session?.user ?? null)
        
        if (session?.user) {
          await loadUserData(session.user.id)
        } else {
          setProfile(null)
          setOrganization(null)
        }
        
        setLoading(false)
      }
    )

    return () => {
      subscription.unsubscribe()
      clearTimeout(fallbackTimeout)
    }
  }, [])

  const loadUserData = async (userId: string, retryCount = 0) => {
    const maxRetries = 3
    const baseTimeout = 10000 // Increased from 5000 to 10000ms
    const currentTimeout = baseTimeout + (retryCount * 5000) // Exponential backoff
    
    try {
      console.log(`Loading user data (attempt ${retryCount + 1}/${maxRetries + 1})`)
      
      // Clear any previous connection errors
      if (retryCount === 0) {
        setConnectionError(null)
      }
      
      // Create timeout promise with exponential backoff
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), currentTimeout)
      )
      
      // Load user profile with timeout
      let profileResult = await Promise.race([
        AuthService.getProfile(userId),
        timeoutPromise
      ]) as any

      // If profile is missing (e.g., 406 from single()) create a minimal one and retry once
      if (!profileResult?.data && user) {
        try {
          console.log('Creating missing profile for user:', userId)
          await supabase
            .from('profiles')
            .upsert({
              id: user.id,
              email: user.email || '',
              first_name: (user.user_metadata as any)?.first_name || null,
              last_name: (user.user_metadata as any)?.last_name || null,
            }, { onConflict: 'id' })
          // retry fetch
          profileResult = await Promise.race([
            AuthService.getProfile(userId),
            timeoutPromise
          ]) as any
        } catch (e) {
          console.warn('Failed to upsert missing profile, proceeding without it', e)
        }
      }
      
      if (profileResult?.data) {
        setProfile(profileResult.data)
        console.log('Profile loaded successfully:', profileResult.data.email)
        
        // Load organization if user has one
        if (profileResult.data.organization_id) {
          try {
            const orgResult = await Promise.race([
              AuthService.getOrganization(profileResult.data.organization_id),
              timeoutPromise
            ]) as any
            
            if (orgResult.data) {
              setOrganization(orgResult.data)
              console.log('Organization loaded successfully:', orgResult.data.name)
            }
          } catch (orgError) {
            console.warn('Failed to load organization, proceeding without it', orgError)
            setOrganization(null)
          }
        }
      } else {
        setProfile(null)
        setOrganization(null)
      }
    } catch (error) {
      console.error(`Error loading user data (attempt ${retryCount + 1}):`, error)
      
      // Retry with exponential backoff if we haven't exceeded max retries
      if (retryCount < maxRetries && error instanceof Error && error.message === 'Request timeout') {
        console.log(`Retrying in ${(retryCount + 1) * 2} seconds...`)
        setConnectionError(`Connection slow, retrying... (${retryCount + 1}/${maxRetries})`)
        setTimeout(() => {
          loadUserData(userId, retryCount + 1)
        }, (retryCount + 1) * 2000) // 2s, 4s, 6s delays
        return
      }
      
      // Set connection error for final failure
      if (error instanceof Error && error.message === 'Request timeout') {
        setConnectionError('Connection timeout. Please check your internet connection and try again.')
      } else {
        setConnectionError('Unable to load user data. Please try again.')
      }
      
      // Set default values on final error to prevent hanging
      setProfile(null)
      setOrganization(null)
    }
  }

  const signUp = async (data: SignupData): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await AuthService.signUp(data)
      return result
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email: string, password: string): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await AuthService.signIn({ email, password })
      return result
    } finally {
      setLoading(false)
    }
  }

  const signOut = async (): Promise<void> => {
    setLoading(true)
    try {
      await AuthService.signOut()
      setUser(null)
      setSession(null)
      setProfile(null)
      setOrganization(null)
    } catch (error) {
      console.error('Error signing out:', error)
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (email: string): Promise<ApiResponse> => {
    return await AuthService.resetPassword(email)
  }

  const updatePassword = async (newPassword: string): Promise<ApiResponse> => {
    return await AuthService.updatePassword(newPassword)
  }

  const updateProfile = async (updates: Partial<Profile>): Promise<ApiResponse> => {
    if (!user) {
      return { error: 'No user logged in' }
    }

    const result = await AuthService.updateProfile(user.id, updates)
    
    if (result.data) {
      setProfile(result.data)
    }
    
    return result
  }

  const reloadProfile = async (): Promise<void> => {
    try {
      console.log('Reloading profile...')
      
      // Add a small delay to ensure database transaction has committed
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const res = await AuthService.getCurrentUser()
      console.log('getCurrentUser result:', res)
      
      if (res.data) {
        console.log('Setting profile:', res.data.profile)
        setProfile(res.data.profile || null)
        
        if (res.data.profile?.organization_id) {
          console.log('Loading organization:', res.data.profile.organization_id)
          const org = await AuthService.getOrganization(res.data.profile.organization_id)
          console.log('getOrganization result:', org)
          
          if (org.data) {
            setOrganization(org.data)
          }
        } else {
          console.log('No organization_id found, clearing organization')
          setOrganization(null)
        }
      }
    } catch (e) {
      console.error('Failed to reload profile', e)
    }
  }

  const clearConnectionError = () => {
    setConnectionError(null)
  }

  const refreshOrganization = async (): Promise<void> => {
    if (!profile?.organization_id) return
    
    try {
      const result = await AuthService.getOrganization(profile.organization_id)
      if (result.data) {
        setOrganization(result.data)
      }
    } catch (error) {
      console.error('Error refreshing organization:', error)
    }
  }

  const hasPermission = (permission: string): boolean => {
    if (!profile?.role) return false
    
    // Admin has all permissions
    if (profile.role.name === 'admin') return true
    
    // Check if role has specific permission
    return profile.role.permissions?.includes(permission) ?? false
  }

  const isAdmin = (): boolean => {
    return profile?.role?.name === 'admin' || false;
  };

  const isMember = (): boolean => {
    return profile?.role?.name === 'member' || false;
  };

  const value: AuthContextType = {
    // Auth state
    user,
    session,
    profile,
    organization,
    loading,
    connectionError,
    
    // Auth methods
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    
    // Organization methods
    refreshOrganization,
    
    // Utility methods
    reloadProfile,
    hasPermission,
    isAdmin,
    isMember,
    clearConnectionError
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Higher-order component for protected routes
export function withAuth<P extends object>(Component: React.ComponentType<P>) {
  return function AuthenticatedComponent(props: P) {
    const { user, loading } = useAuth()
    
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )
    }
    
    if (!user) {
      // Redirect to login or show login form
      window.location.href = '/login'
      return null
    }
    
    return <Component {...props} />
  }
}

// Hook for checking permissions
export function usePermissions() {
  const { hasPermission, isAdmin, isMember } = useAuth()
  
  return {
    hasPermission,
    isAdmin,
    isMember,
    canManageUsers: hasPermission('manage_users') || isAdmin(),
    canManageMeetings: hasPermission('manage_meetings') || isAdmin(),
    canManageOrganization: hasPermission('manage_organization') || isAdmin(),
    canViewAnalytics: hasPermission('view_analytics') || isAdmin(),
    canManageRoles: hasPermission('manage_roles') || isAdmin(),
    canManageDepartments: hasPermission('manage_departments') || isAdmin(),
    canInviteUsers: hasPermission('invite_users') || isAdmin(),
    canDeleteMeetings: hasPermission('delete_meetings') || isAdmin(),
    canExportData: hasPermission('export_data') || isAdmin()
  }
}