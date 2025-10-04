import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Users, Globe, Lock, Save, X, Plus } from 'lucide-react';
import { useMeeting } from '../../contexts/MeetingContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils/dateUtils';
import type { MeetingFormData } from '../../types';

interface Participant {
  email: string;
  role: 'host' | 'participant' | 'observer';
}

const EditMeetingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { organization, members } = useOrganization();
  const { getMeeting, updateMeeting, loading } = useMeeting();
  
  const [meeting, setMeeting] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState<MeetingFormData>({
    title: '',
    description: '',
    scheduled_at: '',
    duration_minutes: 60,
    meeting_type: 'internal',
    is_public: false,
    participants: []
  });
  
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newParticipantEmail, setNewParticipantEmail] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);

  useEffect(() => {
    if (id) {
      loadMeeting();
    }
  }, [id]);

  const loadMeeting = async () => {
    if (!id) return;
    
    setIsLoading(true);
    try {
      const meetingData = await getMeeting(id);
      if (meetingData) {
        setMeeting(meetingData);
        
        // Check if user can edit this meeting
        const canEdit = meetingData.created_by === user?.id || 
                       user?.role === 'admin' || 
                       user?.role === 'owner';
        
        if (!canEdit) {
          setError('You do not have permission to edit this meeting');
          return;
        }
        
        // Populate form data
        setFormData({
          title: meetingData.title || '',
          description: meetingData.description || '',
          scheduled_at: meetingData.scheduled_at ? new Date(meetingData.scheduled_at).toISOString().slice(0, 16) : '',
          duration_minutes: meetingData.duration_minutes || 60,
          meeting_type: meetingData.meeting_type || 'internal',
          is_public: meetingData.is_public || false,
          participants: []
        });
        
        // Load existing participants
        if (meetingData.participants) {
          const existingParticipants = meetingData.participants
            .filter((p: any) => p.email)
            .map((p: any) => ({
              email: p.email,
              role: p.role || 'participant'
            }));
          setParticipants(existingParticipants);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load meeting');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof MeetingFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addParticipant = (email: string, role: 'host' | 'participant' | 'observer' = 'participant') => {
    if (!email.trim()) return;
    
    const exists = participants.some(p => p.email.toLowerCase() === email.toLowerCase());
    if (exists) return;
    
    setParticipants(prev => [...prev, { email: email.trim(), role }]);
    setNewParticipantEmail('');
    setShowMemberDropdown(false);
  };

  const removeParticipant = (email: string) => {
    setParticipants(prev => prev.filter(p => p.email !== email));
  };

  const updateParticipantRole = (email: string, role: 'host' | 'participant' | 'observer') => {
    setParticipants(prev => 
      prev.map(p => p.email === email ? { ...p, role } : p)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setError('');
    setIsSaving(true);
    
    try {
      const validParticipants = participants
        .filter(p => p.email.trim())
        .map(p => ({ email: p.email.trim(), role: p.role }));
      
      await updateMeeting(id, {
        ...formData,
        participants: validParticipants
      });
      
      navigate(`/meetings/${id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to update meeting');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredMembers = members.filter(member =>
    member.profile?.email?.toLowerCase().includes(newParticipantEmail.toLowerCase()) &&
    !participants.some(p => p.email === member.profile?.email)
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading meeting...</p>
        </div>
      </div>
    );
  }

  if (error && !meeting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <X className="h-12 w-12 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link to="/meetings" className="btn-primary">
            Back to Meetings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center space-x-4">
              <Link
                to={`/meetings/${id}`}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-6 w-6" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Edit Meeting</h1>
                <p className="text-gray-600">Update meeting details and participants</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Meeting Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Meeting Details</h2>
            
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Title */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Meeting Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="input-field"
                  placeholder="Enter meeting title"
                  required
                />
              </div>
              
              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  className="input-field"
                  placeholder="Enter meeting description"
                />
              </div>
              
              {/* Scheduled Date & Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="inline h-4 w-4 mr-1" />
                  Scheduled Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={formData.scheduled_at}
                  onChange={(e) => handleInputChange('scheduled_at', e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              
              {/* Duration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Clock className="inline h-4 w-4 mr-1" />
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => handleInputChange('duration_minutes', parseInt(e.target.value) || 0)}
                  className="input-field"
                  min="15"
                  step="15"
                  placeholder="60"
                />
              </div>
              
              {/* Meeting Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Meeting Type
                </label>
                <select
                  value={formData.meeting_type}
                  onChange={(e) => handleInputChange('meeting_type', e.target.value as 'internal' | 'external' | 'public')}
                  className="input-field"
                >
                  <option value="internal">Internal</option>
                  <option value="external">External</option>
                  <option value="public">Public</option>
                </select>
              </div>
              
              {/* Public Access */}
              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.is_public}
                    onChange={(e) => handleInputChange('is_public', e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    {formData.is_public ? (
                      <><Globe className="inline h-4 w-4 mr-1" />Public Access</>
                    ) : (
                      <><Lock className="inline h-4 w-4 mr-1" />Private Meeting</>
                    )}
                  </span>
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  {formData.is_public 
                    ? 'Anyone with the link can join this meeting'
                    : 'Only invited participants can join'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Participants */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">
              <Users className="inline h-5 w-5 mr-2" />
              Participants
            </h2>
            
            {/* Add Participant */}
            <div className="mb-6">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="email"
                    value={newParticipantEmail}
                    onChange={(e) => {
                      setNewParticipantEmail(e.target.value);
                      setShowMemberDropdown(true);
                    }}
                    onFocus={() => setShowMemberDropdown(true)}
                    className="input-field"
                    placeholder="Enter email address"
                  />
                  
                  {showMemberDropdown && newParticipantEmail && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                      {filteredMembers.length > 0 ? (
                        filteredMembers.map((member) => (
                          <button
                            key={member.user_id}
                            type="button"
                            onClick={() => addParticipant(member.profile?.email || '', 'participant')}
                            className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                          >
                            <div>
                              <div className="font-medium">
                                {member.profile?.full_name || 'Unknown'}
                              </div>
                              <div className="text-gray-500 text-xs">
                                {member.profile?.email}
                              </div>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-sm text-gray-500">
                          No matching members found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                <button
                  type="button"
                  onClick={() => addParticipant(newParticipantEmail)}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>
            
            {/* Participants List */}
            {participants.length > 0 && (
              <div className="space-y-3">
                {participants.map((participant, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{participant.email}</div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <select
                        value={participant.role}
                        onChange={(e) => updateParticipantRole(participant.email, e.target.value as any)}
                        className="text-sm border border-gray-300 rounded px-2 py-1"
                      >
                        <option value="participant">Participant</option>
                        <option value="host">Host</option>
                        <option value="observer">Observer</option>
                      </select>
                      
                      <button
                        type="button"
                        onClick={() => removeParticipant(participant.email)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {participants.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No participants added yet</p>
                <p className="text-sm">Add participants by entering their email addresses above</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <Link
              to={`/meetings/${id}`}
              className="btn-secondary"
            >
              Cancel
            </Link>
            
            <button
              type="submit"
              disabled={isSaving || !formData.title.trim()}
              className="btn-primary flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMeetingPage;