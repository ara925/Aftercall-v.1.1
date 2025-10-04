import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { OrganizationService } from '../services/organization'
import { useAuth } from './AuthContext'
import type { 
  Organization, 
  Department, 
  Role, 
  Profile,
  OrganizationStats,
  ApiResponse 
} from '../types'

interface OrganizationContextType {
  // Organization data
  organization: Organization | null
  departments: Department[]
  roles: Role[]
  members: Profile[]
  stats: OrganizationStats | null
  loading: boolean
  error: string | null
  
  // Organization methods
  updateOrganization: (updates: Partial<Organization>) => Promise<ApiResponse>
  refreshOrganization: () => Promise<void>
  
  // Department methods
  createDepartment: (name: string, description?: string) => Promise<ApiResponse<Department>>
  updateDepartment: (id: string, updates: Partial<Department>) => Promise<ApiResponse>
  deleteDepartment: (id: string) => Promise<ApiResponse>
  refreshDepartments: () => Promise<void>
  
  // Role methods
  createRole: (name: string, description?: string, permissions?: string[]) => Promise<ApiResponse<Role>>
  updateRole: (id: string, updates: Partial<Role>) => Promise<ApiResponse>
  deleteRole: (id: string) => Promise<ApiResponse>
  refreshRoles: () => Promise<void>
  
  // Member methods
  getMembers: () => Promise<void>
  updateMember: (userId: string, updates: { role_id?: string; department_id?: string }) => Promise<ApiResponse>
  removeMember: (userId: string) => Promise<ApiResponse>
  
  // Stats methods
  refreshStats: () => Promise<void>
  
  // Utility methods
  getDepartmentById: (id: string) => Department | undefined
  getRoleById: (id: string) => Role | undefined
  getMemberById: (id: string) => Profile | undefined
  getDepartmentMembers: (departmentId: string) => Profile[]
  getRoleMembers: (roleId: string) => Profile[]
}

export const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined)

interface OrganizationProviderProps {
  children: ReactNode
}

export function OrganizationProvider({ children }: OrganizationProviderProps) {
  const { user, profile, organization: authOrganization } = useAuth()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [members, setMembers] = useState<Profile[]>([])
  const [stats, setStats] = useState<OrganizationStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sync with auth organization
  useEffect(() => {
    if (authOrganization) {
      setOrganization(authOrganization)
      loadOrganizationData(authOrganization.id)
    } else {
      setOrganization(null)
      setDepartments([])
      setRoles([])
      setMembers([])
      setStats(null)
      setError(null)
    }
  }, [authOrganization])

  // Load organization data when user has organization_id but no organization object
  useEffect(() => {
    if (profile?.organization_id && !authOrganization) {
      loadOrganizationFromId(profile.organization_id)
    }
  }, [profile, authOrganization])

  const loadOrganizationFromId = async (orgId: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await OrganizationService.getOrganization(orgId)
      if (response.error) {
        setError(response.error)
        setOrganization(null)
      } else if (response.data) {
        setOrganization(response.data)
        await loadOrganizationData(orgId)
      }
    } catch (error) {
      setError('Failed to fetch organization')
      setOrganization(null)
    } finally {
      setLoading(false)
    }
  }

  const loadOrganizationData = async (orgId: string) => {
    setLoading(true)
    setError(null)
    const controller = new AbortController()
    try {
      // Load sequentially but allow abort to prevent net::ERR_ABORTED noise on navigation
      await loadDepartments(orgId, controller.signal)
      await loadRoles(orgId, controller.signal)
      await loadMembers(orgId, controller.signal)
      await loadStats(orgId, controller.signal)
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error loading organization data:', error)
        setError('Failed to load organization data')
      }
    } finally {
      setLoading(false)
    }
    return () => controller.abort()
  }

  const loadDepartments = async (orgId: string, signal?: AbortSignal) => {
    try {
      const result = await OrganizationService.getDepartments(orgId, signal)
      if (result.data) {
        setDepartments(result.data)
      } else if (result.error) {
        console.warn('Failed to load departments:', result.error)
        setDepartments([])
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error loading departments:', error)
      }
      setDepartments([])
    }
  }

  const loadRoles = async (orgId: string, signal?: AbortSignal) => {
    try {
      const result = await OrganizationService.getRoles(orgId, signal)
      if (result.data) {
        setRoles(result.data)
      } else if (result.error) {
        console.warn('Failed to load roles:', result.error)
        setRoles([])
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error loading roles:', error)
      }
      setRoles([])
    }
  }

  const loadMembers = async (orgId: string, signal?: AbortSignal) => {
    try {
      const result = await OrganizationService.getMembers(orgId, signal)
      if (result.data) {
        setMembers(result.data)
      } else if (result.error) {
        console.warn('Failed to load members:', result.error)
        setMembers([])
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error loading members:', error)
      }
      setMembers([])
    }
  }

  const loadStats = async (orgId: string, signal?: AbortSignal) => {
    try {
      const result = await OrganizationService.getOrganizationStats(orgId, signal)
      if (result.data) {
        setStats(result.data)
      } else if (result.error) {
        console.warn('Failed to load stats:', result.error)
        setStats(null)
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error loading stats:', error)
      }
      setStats(null)
    }
  }

  const updateOrganization = async (updates: Partial<Organization>): Promise<ApiResponse> => {
    if (!organization) {
      return { error: 'No organization loaded' }
    }

    const result = await OrganizationService.updateOrganization(organization.id, updates)
    
    if (result.data) {
      setOrganization({ ...organization, ...updates })
    }
    
    return result
  }

  const refreshOrganization = async (): Promise<void> => {
    if (!organization) return
    
    try {
      const result = await OrganizationService.getOrganization(organization.id)
      if (result.data) {
        setOrganization(result.data)
      }
    } catch (error) {
      console.error('Error refreshing organization:', error)
    }
  }

  const createDepartment = async (name: string, description?: string): Promise<ApiResponse<Department>> => {
    if (!organization) {
      return { error: 'No organization loaded' }
    }

    const result = await OrganizationService.createDepartment(organization.id, { name, description })
    
    if (result.data) {
      setDepartments(prev => [...prev, result.data!])
    }
    
    return result
  }

  const updateDepartment = async (id: string, updates: Partial<Department>): Promise<ApiResponse> => {
    const result = await OrganizationService.updateDepartment(id, updates)
    
    if (result.message) {
      setDepartments(prev => 
        prev.map(dept => dept.id === id ? { ...dept, ...updates } : dept)
      )
    }
    
    return result
  }

  const deleteDepartment = async (id: string): Promise<ApiResponse> => {
    const result = await OrganizationService.deleteDepartment(id)
    
    if (result.message) {
      setDepartments(prev => prev.filter(dept => dept.id !== id))
    }
    
    return result
  }

  const refreshDepartments = async (): Promise<void> => {
    if (!organization) return
    await loadDepartments(organization.id)
  }

  const createRole = async (name: string, description?: string, permissions?: string[]): Promise<ApiResponse<Role>> => {
    if (!organization) {
      return { error: 'No organization loaded' }
    }

    const result = await OrganizationService.createRole(organization.id, { name, description, permissions })
    
    if (result.data) {
      setRoles(prev => [...prev, result.data!])
    }
    
    return result
  }

  const updateRole = async (id: string, updates: Partial<Role>): Promise<ApiResponse> => {
    const result = await OrganizationService.updateRole(id, updates)
    
    if (result.message) {
      setRoles(prev => 
        prev.map(role => role.id === id ? { ...role, ...updates } : role)
      )
    }
    
    return result
  }

  const deleteRole = async (id: string): Promise<ApiResponse> => {
    const result = await OrganizationService.deleteRole(id)
    
    if (result.message) {
      setRoles(prev => prev.filter(role => role.id !== id))
    }
    
    return result
  }

  const refreshRoles = async (): Promise<void> => {
    if (!organization) return
    await loadRoles(organization.id)
  }

  const getMembers = async (): Promise<void> => {
    if (!organization) return
    await loadMembers(organization.id)
  }

  const updateMember = async (userId: string, updates: { role_id?: string; department_id?: string }): Promise<ApiResponse> => {
    const result = await OrganizationService.updateMember(userId, updates)
    
    if (result.message) {
      setMembers(prev => 
        prev.map(member => 
          member.id === userId 
            ? { 
                ...member, 
                role_id: updates.role_id || member.role_id,
                department_id: updates.department_id || member.department_id
              } 
            : member
        )
      )
    }
    
    return result
  }

  const removeMember = async (userId: string): Promise<ApiResponse> => {
    const result = await OrganizationService.removeMember(userId)
    
    if (result.message) {
      setMembers(prev => prev.filter(member => member.id !== userId))
    }
    
    return result
  }

  const refreshStats = async (): Promise<void> => {
    if (!organization) return
    await loadStats(organization.id)
  }

  const getDepartmentById = (id: string): Department | undefined => {
    return departments.find(dept => dept.id === id)
  }

  const getRoleById = (id: string): Role | undefined => {
    return roles.find(role => role.id === id)
  }

  const getMemberById = (id: string): Profile | undefined => {
    return members.find(member => member.id === id)
  }

  const getDepartmentMembers = (departmentId: string): Profile[] => {
    return members.filter(member => member.department_id === departmentId)
  }

  const getRoleMembers = (roleId: string): Profile[] => {
    return members.filter(member => member.role_id === roleId)
  }

  const value: OrganizationContextType = {
    // Organization data
    organization,
    departments,
    roles,
    members,
    stats,
    loading,
    error,
    
    // Organization methods
    updateOrganization,
    refreshOrganization,
    
    // Department methods
    createDepartment,
    updateDepartment,
    deleteDepartment,
    refreshDepartments,
    
    // Role methods
    createRole,
    updateRole,
    deleteRole,
    refreshRoles,
    
    // Member methods
    getMembers,
    updateMember,
    removeMember,
    
    // Stats methods
    refreshStats,
    
    // Utility methods
    getDepartmentById,
    getRoleById,
    getMemberById,
    getDepartmentMembers,
    getRoleMembers
  }

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

export function useOrganization(): OrganizationContextType {
  const context = useContext(OrganizationContext)
  if (context === undefined) {
    throw new Error('useOrganization must be used within an OrganizationProvider')
  }
  return context
}

// Convenience hooks removed for HMR compatibility - use useOrganization() directly