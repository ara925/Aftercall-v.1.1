import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  FileText,
  Link as LinkIcon,
  Plus,
  X,
  Save,
  Send
} from 'lucide-react';
import { useMeeting } from '../../contexts/MeetingContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useAuth } from '../../contexts/AuthContext';
import type { CreateMeetingData } from '../../types';

interface Participant {
  email: string;
  role: 'host' | 'participant';
}

const NewMeetingPage: React.FC = () => {
  const [formData, setFormData] = useState<CreateMeetingData>({
    title: '',
    description: '',
    scheduled_at: '',
    duration: 60,
    location: '',
    meeting_url: '',
    is_public: false,
    requires_approval: false
  });
  
  const [participants, setParticipants] = useState<Participant[]>([{ email: '', role: 'participant' }]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);

  const { createMeeting } = useMeeting();
  const { members } = useOrganization();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Set default date to current time + 1 hour
    const now = new Date();
    now.setHours(now.getHours() + 1);
    now.setMinutes(0);
    now.setSeconds(0);
    
    const isoString = now.toISOString().slice(0, 16);
    setFormData(prev => ({ ...prev, scheduled_at: isoString }));
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const addParticipant = () => {
    setParticipants(prev => [...prev, { email: '', role: 'participant' }]);
  };

  const removeParticipant = (index: number) => {
    setParticipants(prev => prev.filter((_, i) => i !== index));
  };

  const updateParticipant = (index: number, field: keyof Participant, value: string) => {
    setParticipants(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError('Meeting title is required');
      return false;
    }
    
    if (!formData.scheduled_at) {
      setError('Meeting date and time is required');
      return false;
    }
    
    const meetingDate = new Date(formData.scheduled_at);
    if (meetingDate <= new Date()) {
      setError('Meeting must be scheduled for a future date and time');
      return false;
    }
    
    if (formData.duration < 15 || formData.duration > 480) {
      setError('Meeting duration must be between 15 minutes and 8 hours');
      return false;
    }
    
    // Validate participants
    const validParticipants = participants.filter(p => p.email.trim());
    for (const participant of validParticipants) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(participant.email)) {
        setError(`Invalid email address: ${participant.email}`);
        return false;
      }
    }
    
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setError('');
    setIsLoading(true);
    
    try {
      const validParticipants = participants
        .filter(p => p.email.trim())
        .map(p => ({ email: p.email.trim(), role: p.role }));
      
      const meeting = await createMeeting({
        ...formData,
        participants: validParticipants
      });
      
      navigate(`/meetings/${meeting.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create meeting');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      const validParticipants = participants
        .filter(p => p.email.trim())
        .map(p => ({ email: p.email.trim(), role: p.role }));
      
      const meeting = await createMeeting({
        ...formData,
        status: 'draft',
        participants: validParticipants
      });
      
      navigate(`/meetings/${meeting.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to save draft');
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedEmails = members?.map(member => member.email) || [];

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
          Meeting Title *
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={formData.title}
          onChange={handleInputChange}
          className="input"
          placeholder="Weekly team standup"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={formData.description}
          onChange={handleInputChange}
          className="input"
          placeholder="Describe the purpose and agenda of this meeting..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="scheduled_at" className="block text-sm font-medium text-gray-700 mb-1">
            Date & Time *
          </label>
          <input
            id="scheduled_at"
            name="scheduled_at"
            type="datetime-local"
            required
            value={formData.scheduled_at}
            onChange={handleInputChange}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">
            Duration (minutes) *
          </label>
          <select
            id="duration"
            name="duration"
            value={formData.duration}
            onChange={handleInputChange}
            className="input"
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>1 hour</option>
            <option value={90}>1.5 hours</option>
            <option value={120}>2 hours</option>
            <option value={180}>3 hours</option>
            <option value={240}>4 hours</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <input
            id="location"
            name="location"
            type="text"
            value={formData.location}
            onChange={handleInputChange}
            className="input"
            placeholder="Conference Room A, Building 1"
          />
        </div>

        <div>
          <label htmlFor="meeting_url" className="block text-sm font-medium text-gray-700 mb-1">
            Meeting URL
          </label>
          <input
            id="meeting_url"
            name="meeting_url"
            type="url"
            value={formData.meeting_url}
            onChange={handleInputChange}
            className="input"
            placeholder="https://zoom.us/j/123456789"
          />
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Participants</h3>
          <button
            type="button"
            onClick={addParticipant}
            className="btn-secondary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Participant
          </button>
        </div>
        
        <div className="space-y-3">
          {participants.map((participant, index) => (
            <div key={index} className="flex gap-3 items-center">
              <div className="flex-1">
                <input
                  type="email"
                  value={participant.email}
                  onChange={(e) => updateParticipant(index, 'email', e.target.value)}
                  className="input"
                  placeholder="participant@company.com"
                  list={`suggestions-${index}`}
                />
                <datalist id={`suggestions-${index}`}>
                  {suggestedEmails.map((email, i) => (
                    <option key={i} value={email} />
                  ))}
                </datalist>
              </div>
              
              <select
                value={participant.role}
                onChange={(e) => updateParticipant(index, 'role', e.target.value as 'host' | 'participant')}
                className="input w-32"
              >
                <option value="participant">Participant</option>
                <option value="host">Host</option>
              </select>
              
              {participants.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeParticipant(index)}
                  className="p-2 text-red-600 hover:text-red-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Meeting Settings</h3>
        
        <div className="space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="is_public"
              checked={formData.is_public}
              onChange={handleInputChange}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <span className="ml-2 text-sm text-gray-700">
              Make this meeting publicly accessible
            </span>
          </label>
          
          <label className="flex items-center">
            <input
              type="checkbox"
              name="requires_approval"
              checked={formData.requires_approval}
              onChange={handleInputChange}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <span className="ml-2 text-sm text-gray-700">
              Require approval for participants to join
            </span>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Schedule New Meeting</h1>
              <p className="text-gray-600">
                Create a new meeting and invite participants
              </p>
            </div>
            <button
              onClick={() => navigate('/meetings')}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
              step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              1
            </div>
            <div className={`w-16 h-0.5 ${step >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`} />
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
              step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              2
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <form onSubmit={handleSubmit}>
            <div className="p-6">
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  {step === 1 ? 'Meeting Details' : 'Participants & Settings'}
                </h2>
                <p className="text-gray-600">
                  {step === 1 
                    ? 'Enter the basic information about your meeting'
                    : 'Add participants and configure meeting settings'
                  }
                </p>
              </div>

              {error && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700">
                  <span className="text-sm">{error}</span>
                </div>
              )}

              {step === 1 && renderStep1()}
              {step === 2 && renderStep2()}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
              <div>
                {step === 2 && (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn-secondary"
                  >
                    Back
                  </button>
                )}
              </div>
              
              <div className="flex space-x-3">
                {step === 2 && (
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isLoading}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </button>
                )}
                
                {step === 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-primary"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn-primary flex items-center gap-2"
                  >
                    {isLoading ? (
                      'Creating...'
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Create Meeting
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewMeetingPage;