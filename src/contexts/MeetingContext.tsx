import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react'
import { MeetingService } from '../services/meeting'
import { useAuth } from './AuthContext'
import type { 
  Meeting, 
  MeetingWithDetails,
  MeetingParticipant,
  CreateMeetingData,
  UpdateMeetingData,
  ApiResponse,
  PaginatedResponse
} from '../types'

interface MeetingContextType {
  // Meeting data
  meetings: Meeting[]
  currentMeeting: MeetingWithDetails | null
  participants: MeetingParticipant[]
  loading: boolean
  
  // Meeting CRUD operations
  createMeeting: (data: CreateMeetingData) => Promise<ApiResponse<Meeting>>
  getMeeting: (id: string) => Promise<ApiResponse<MeetingWithDetails>>
  getMeetingByToken: (token: string) => Promise<ApiResponse<MeetingWithDetails>>
  updateMeeting: (id: string, data: UpdateMeetingData) => Promise<ApiResponse>
  deleteMeeting: (id: string) => Promise<ApiResponse>
  
  // Meeting list operations
  getMeetings: (page?: number, limit?: number, filters?: any) => Promise<PaginatedResponse<Meeting>>
  refreshMeetings: () => Promise<void>
  
  // Meeting state management
  setCurrentMeeting: (meeting: MeetingWithDetails | null) => void
  clearCurrentMeeting: () => void
  
  // Meeting lifecycle
  startMeeting: (id: string) => Promise<ApiResponse>
  endMeeting: (id: string) => Promise<ApiResponse>
  
  // Participant management
  addParticipant: (meetingId: string, userId: string, role?: string) => Promise<ApiResponse>
  removeParticipant: (meetingId: string, userId: string) => Promise<ApiResponse>
  updateParticipantRole: (meetingId: string, userId: string, role: string) => Promise<ApiResponse>
  getParticipants: (meetingId: string) => Promise<ApiResponse<MeetingParticipant[]>>
  
  // Recording management
  uploadRecording: (meetingId: string, file: File, metadata?: any) => Promise<ApiResponse>
  
  // Summary and notes
  generateSummary: (meetingId: string) => Promise<ApiResponse>
  updateNotes: (meetingId: string, notes: string) => Promise<ApiResponse>
  
  // Utility methods
  getMeetingById: (id: string) => Meeting | undefined
  getUpcomingMeetings: () => Meeting[]
  getPastMeetings: () => Meeting[]
  getTodaysMeetings: () => Meeting[]
}

export const MeetingContext = createContext<MeetingContextType | undefined>(undefined)

interface MeetingProviderProps {
  children: ReactNode
}

export function MeetingProvider({ children }: MeetingProviderProps) {
  const { user, organization } = useAuth()
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [currentMeeting, setCurrentMeetingState] = useState<MeetingWithDetails | null>(null)
  const [participants, setParticipants] = useState<MeetingParticipant[]>([])
  const [loading, setLoading] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  
  // Clean up abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const createMeeting = async (data: CreateMeetingData): Promise<ApiResponse<Meeting>> => {
    if (!organization) {
      return { error: 'No organization context' }
    }

    setLoading(true)
    try {
      const result = await MeetingService.createMeeting({
        ...data,
        organization_id: organization.id
      })
      
      if (result.data) {
        setMeetings(prev => [result.data!, ...prev])
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getMeeting = async (id: string): Promise<ApiResponse<MeetingWithDetails>> => {
    setLoading(true)
    try {
      const result = await MeetingService.getMeeting(id)
      
      if (result.data) {
        setCurrentMeetingState(result.data)
        
        // Update meetings list if this meeting exists in it
        setMeetings(prev => 
          prev.map(meeting => 
            meeting.id === id 
              ? { ...meeting, ...result.data } 
              : meeting
          )
        )
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getMeetingByToken = async (token: string): Promise<ApiResponse<MeetingWithDetails>> => {
    setLoading(true)
    try {
      const result = await MeetingService.getMeetingByPublicToken(token)
      
      if (result.data) {
        setCurrentMeetingState(result.data)
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const updateMeeting = async (id: string, data: UpdateMeetingData): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await MeetingService.updateMeeting(id, data)
      
      if (result.message) {
        // Update meetings list
        setMeetings(prev => 
          prev.map(meeting => 
            meeting.id === id 
              ? { ...meeting, ...data } 
              : meeting
          )
        )
        
        // Update current meeting if it's the same
        if (currentMeeting && currentMeeting.id === id) {
          setCurrentMeetingState(prev => 
            prev ? { ...prev, ...data } : null
          )
        }
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const deleteMeeting = async (id: string): Promise<ApiResponse> => {
    setLoading(true)
    try {
      const result = await MeetingService.deleteMeeting(id)
      
      if (result.message) {
        setMeetings(prev => prev.filter(meeting => meeting.id !== id))
        
        if (currentMeeting && currentMeeting.id === id) {
          setCurrentMeetingState(null)
        }
      }
      
      return result
    } finally {
      setLoading(false)
    }
  }

  const getMeetings = async (page = 1, limit = 20, filters?: any): Promise<PaginatedResponse<Meeting>> => {
    if (!organization) {
      return { data: [], total: 0, page, limit, totalPages: 0 }
    }

    // Cancel any previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    const controller = new AbortController()
    abortControllerRef.current = controller

    setLoading(true)
    try {
      const result = await MeetingService.getMeetings(organization.id, page, limit, filters, controller.signal)
      
      // Only update state if request wasn't aborted
      if (!controller.signal.aborted && result.data) {
        if (page === 1) {
          setMeetings(result.data.data || [])
        } else {
          setMeetings(prev => [...prev, ...(result.data!.data || [])])
        }
      }
      
      return result.data || { data: [], total: 0, page, limit, totalPages: 0 }
    } catch (error: any) {
      if (error?.code === 'REQUEST_CANCELLED') {
        return { data: [], total: 0, page, limit, totalPages: 0 }
      }
      throw error
    } finally {
      setLoading(false)
    }
  }

  const refreshMeetings = async (): Promise<void> => {
    await getMeetings(1, 20)
  }

  const setCurrentMeeting = (meeting: MeetingWithDetails | null): void => {
    setCurrentMeetingState(meeting)
  }

  const clearCurrentMeeting = (): void => {
    setCurrentMeetingState(null)
    setParticipants([])
  }

  const startMeeting = async (id: string): Promise<ApiResponse> => {
    const result = await MeetingService.startMeeting(id)
    
    if (result.message) {
      // Update meeting status
      setMeetings(prev => 
        prev.map(meeting => 
          meeting.id === id 
            ? { ...meeting, status: 'in_progress', started_at: new Date().toISOString() } 
            : meeting
        )
      )
      
      if (currentMeeting && currentMeeting.id === id) {
        setCurrentMeetingState(prev => 
          prev ? { 
            ...prev, 
            status: 'in_progress', 
            started_at: new Date().toISOString() 
          } : null
        )
      }
    }
    
    return result
  }

  const endMeeting = async (id: string): Promise<ApiResponse> => {
    const result = await MeetingService.endMeeting(id)
    
    if (result.message) {
      // Update meeting status
      setMeetings(prev => 
        prev.map(meeting => 
          meeting.id === id 
            ? { ...meeting, status: 'completed', ended_at: new Date().toISOString() } 
            : meeting
        )
      )
      
      if (currentMeeting && currentMeeting.id === id) {
        setCurrentMeetingState(prev => 
          prev ? { 
            ...prev, 
            status: 'completed', 
            ended_at: new Date().toISOString() 
          } : null
        )
      }
    }
    
    return result
  }

  const addParticipant = async (meetingId: string, userId: string, role = 'participant'): Promise<ApiResponse> => {
    const result = await MeetingService.addParticipant(meetingId, userId, role)
    
    if (result.message) {
      // Refresh participants if this is the current meeting
      if (currentMeeting && currentMeeting.id === meetingId) {
        await getParticipants(meetingId)
      }
    }
    
    return result
  }

  const removeParticipant = async (meetingId: string, userId: string): Promise<ApiResponse> => {
    const result = await MeetingService.removeParticipant(meetingId, userId)
    
    if (result.message) {
      setParticipants(prev => 
        prev.filter(p => !(p.meeting_id === meetingId && p.user_id === userId))
      )
    }
    
    return result
  }

  const updateParticipantRole = async (meetingId: string, userId: string, role: string): Promise<ApiResponse> => {
    const result = await MeetingService.updateParticipantRole(meetingId, userId, role)
    
    if (result.message) {
      setParticipants(prev => 
        prev.map(p => 
          p.meeting_id === meetingId && p.user_id === userId 
            ? { ...p, role } 
            : p
        )
      )
    }
    
    return result
  }

  const getParticipants = async (meetingId: string): Promise<ApiResponse<MeetingParticipant[]>> => {
    const result = await MeetingService.getParticipants(meetingId)
    
    if (result.data) {
      setParticipants(result.data)
    }
    
    return result
  }

  const uploadRecording = async (meetingId: string, file: File, metadata?: any): Promise<ApiResponse> => {
    return await MeetingService.uploadRecording(meetingId, file, metadata)
  }

  const generateSummary = async (meetingId: string): Promise<ApiResponse> => {
    const result = await MeetingService.generateSummary(meetingId)
    
    if (result.message && currentMeeting && currentMeeting.id === meetingId) {
      // Refresh current meeting to get updated summary
      await getMeeting(meetingId)
    }
    
    return result
  }

  const updateNotes = async (meetingId: string, notes: string): Promise<ApiResponse> => {
    const result = await updateMeeting(meetingId, { notes })
    return result
  }

  const getMeetingById = (id: string): Meeting | undefined => {
    return meetings.find(meeting => meeting.id === id)
  }

  const getUpcomingMeetings = (): Meeting[] => {
    const now = new Date()
    return meetings.filter(meeting => {
      const meetingDate = new Date(meeting.scheduled_at)
      return meetingDate > now && meeting.status === 'scheduled'
    }).sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
  }

  const getPastMeetings = (): Meeting[] => {
    const now = new Date()
    return meetings.filter(meeting => {
      const meetingDate = new Date(meeting.scheduled_at)
      return meetingDate < now || meeting.status === 'completed'
    }).sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime())
  }

  const getTodaysMeetings = (): Meeting[] => {
    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
    
    return meetings.filter(meeting => {
      const meetingDate = new Date(meeting.scheduled_at)
      return meetingDate >= startOfDay && meetingDate < endOfDay
    }).sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
  }

  const value: MeetingContextType = {
    // Meeting data
    meetings,
    currentMeeting,
    participants,
    loading,
    
    // Meeting CRUD operations
    createMeeting,
    getMeeting,
    getMeetingByToken,
    updateMeeting,
    deleteMeeting,
    
    // Meeting list operations
    getMeetings,
    refreshMeetings,
    
    // Meeting state management
    setCurrentMeeting,
    clearCurrentMeeting,
    
    // Meeting lifecycle
    startMeeting,
    endMeeting,
    
    // Participant management
    addParticipant,
    removeParticipant,
    updateParticipantRole,
    getParticipants,
    
    // Recording management
    uploadRecording,
    
    // Summary and notes
    generateSummary,
    updateNotes,
    
    // Utility methods
    getMeetingById,
    getUpcomingMeetings,
    getPastMeetings,
    getTodaysMeetings
  }

  return (
    <MeetingContext.Provider value={value}>
      {children}
    </MeetingContext.Provider>
  )
}

export function useMeeting(): MeetingContextType {
  const context = useContext(MeetingContext)
  if (context === undefined) {
    throw new Error('useMeeting must be used within a MeetingProvider')
  }
  return context
}

// Hook for meeting list operations
export function useMeetingList() {
  const { 
    meetings, 
    getMeetings, 
    refreshMeetings, 
    loading,
    getUpcomingMeetings,
    getPastMeetings,
    getTodaysMeetings
  } = useMeeting()
  
  return {
    meetings,
    getMeetings,
    refreshMeetings,
    loading,
    getUpcomingMeetings,
    getPastMeetings,
    getTodaysMeetings
  }
}

// Hook for current meeting operations
export function useCurrentMeeting() {
  const { 
    currentMeeting, 
    setCurrentMeeting, 
    clearCurrentMeeting,
    participants,
    getParticipants,
    startMeeting,
    endMeeting,
    generateSummary,
    updateNotes
  } = useMeeting()
  
  return {
    currentMeeting,
    setCurrentMeeting,
    clearCurrentMeeting,
    participants,
    getParticipants,
    startMeeting,
    endMeeting,
    generateSummary,
    updateNotes
  }
}