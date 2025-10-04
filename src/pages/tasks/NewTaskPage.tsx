import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  Users,
  Clock,
  AlertTriangle,
  Plus,
  X,
  Search
} from 'lucide-react';
import { useTask } from '../../contexts/TaskContext';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useMeeting } from '../../contexts/MeetingContext';
import type { TaskPriority, TaskStatus, OrganizationMember, Meeting } from '../../types';
import { formatDateForInput, formatTimeForInput } from '../../utils/dateUtils';

interface TaskFormData {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  due_time: string;
  assigned_to: string;
  meeting_id: string;
  tags: string[];
}

const NewTaskPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { createTask, isLoading } = useTask();
  const { members } = useOrganization();
  const { meetings, getMeetings } = useMeeting();

  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending',
    due_date: '',
    due_time: '',
    assigned_to: '',
    meeting_id: searchParams.get('meeting_id') || '',
    tags: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newTag, setNewTag] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [meetingSearch, setMeetingSearch] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showMeetingDropdown, setShowMeetingDropdown] = useState(false);

  useEffect(() => {
    // Load meetings for selection
    getMeetings(1, 50);
  }, []);

  const handleInputChange = (field: keyof TaskFormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Task title is required';
    }

    if (formData.due_date && formData.due_time) {
      const dueDateTime = new Date(`${formData.due_date}T${formData.due_time}`);
      if (dueDateTime < new Date()) {
        newErrors.due_date = 'Due date cannot be in the past';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const taskData: any = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        priority: formData.priority,
        status: formData.status,
        assigned_to: formData.assigned_to || null,
        meeting_id: formData.meeting_id || null,
        tags: formData.tags.length > 0 ? formData.tags : null
      };

      // Combine date and time for due_date
      if (formData.due_date) {
        const dueDateTime = formData.due_time 
          ? `${formData.due_date}T${formData.due_time}:00`
          : `${formData.due_date}T23:59:59`;
        taskData.due_date = new Date(dueDateTime).toISOString();
      }

      await createTask(taskData);
      
      // Navigate back to tasks list or meeting detail if created from meeting
      if (formData.meeting_id) {
        navigate(`/meetings/${formData.meeting_id}`);
      } else {
        navigate('/tasks');
      }
    } catch (err) {
      console.error('Failed to create task:', err);
      setErrors({ submit: 'Failed to create task. Please try again.' });
    }
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      handleInputChange('tags', [...formData.tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    handleInputChange('tags', formData.tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const filteredMembers = members.filter(member => 
    member.profile?.full_name?.toLowerCase().includes(memberSearch.toLowerCase()) ||
    member.profile?.email?.toLowerCase().includes(memberSearch.toLowerCase())
  );

  const filteredMeetings = meetings.filter(meeting => 
    meeting.title.toLowerCase().includes(meetingSearch.toLowerCase())
  );

  const selectedMember = members.find(m => m.user_id === formData.assigned_to);
  const selectedMeeting = meetings.find(m => m.id === formData.meeting_id);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <button
              onClick={() => navigate(-1)}
              className="mr-4 p-2 text-gray-400 hover:text-gray-600"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Create New Task</h1>
              <p className="text-gray-600">
                Add a new task to track work and assignments
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Basic Information</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className={`input ${errors.title ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Enter task title"
                  maxLength={200}
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={4}
                  className="input"
                  placeholder="Describe the task details, requirements, or notes"
                  maxLength={1000}
                />
                <p className="mt-1 text-sm text-gray-500">
                  {formData.description.length}/1000 characters
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => handleInputChange('priority', e.target.value as TaskPriority)}
                    className="input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleInputChange('status', e.target.value as TaskStatus)}
                    className="input"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Assignment and Due Date */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Assignment & Schedule</h2>
            
            <div className="space-y-6">
              {/* Assigned To */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assign To
                </label>
                <div className="relative">
                  <div
                    className="input cursor-pointer flex items-center justify-between"
                    onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                  >
                    <div className="flex items-center">
                      <User className="h-4 w-4 text-gray-400 mr-2" />
                      {selectedMember ? (
                        <span>{selectedMember.profile?.full_name || selectedMember.profile?.email}</span>
                      ) : (
                        <span className="text-gray-500">Select team member</span>
                      )}
                    </div>
                    {formData.assigned_to && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange('assigned_to', '');
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  
                  {showMemberDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg">
                      <div className="p-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Search members..."
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm"
                          />
                        </div>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {filteredMembers.map((member) => (
                          <button
                            key={member.user_id}
                            type="button"
                            onClick={() => {
                              handleInputChange('assigned_to', member.user_id);
                              setShowMemberDropdown(false);
                              setMemberSearch('');
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center"
                          >
                            <User className="h-4 w-4 text-gray-400 mr-3" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {member.profile?.full_name || 'Unknown'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {member.profile?.email}
                              </div>
                            </div>
                          </button>
                        ))}
                        {filteredMembers.length === 0 && (
                          <div className="px-4 py-2 text-sm text-gray-500">
                            No members found
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Due Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => handleInputChange('due_date', e.target.value)}
                      className={`input pl-10 ${errors.due_date ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                      min={formatDateForInput(new Date())}
                    />
                  </div>
                  {errors.due_date && (
                    <p className="mt-1 text-sm text-red-600">{errors.due_date}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Time
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="time"
                      value={formData.due_time}
                      onChange={(e) => handleInputChange('due_time', e.target.value)}
                      className="input pl-10"
                      disabled={!formData.due_date}
                    />
                  </div>
                  {!formData.due_date && (
                    <p className="mt-1 text-sm text-gray-500">
                      Select a due date first
                    </p>
                  )}
                </div>
              </div>

              {/* Meeting Association */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Related Meeting
                </label>
                <div className="relative">
                  <div
                    className="input cursor-pointer flex items-center justify-between"
                    onClick={() => setShowMeetingDropdown(!showMeetingDropdown)}
                  >
                    <div className="flex items-center">
                      <Users className="h-4 w-4 text-gray-400 mr-2" />
                      {selectedMeeting ? (
                        <span>{selectedMeeting.title}</span>
                      ) : (
                        <span className="text-gray-500">Select related meeting (optional)</span>
                      )}
                    </div>
                    {formData.meeting_id && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange('meeting_id', '');
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  
                  {showMeetingDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg">
                      <div className="p-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="text"
                            value={meetingSearch}
                            onChange={(e) => setMeetingSearch(e.target.value)}
                            placeholder="Search meetings..."
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm"
                          />
                        </div>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {filteredMeetings.map((meeting) => (
                          <button
                            key={meeting.id}
                            type="button"
                            onClick={() => {
                              handleInputChange('meeting_id', meeting.id);
                              setShowMeetingDropdown(false);
                              setMeetingSearch('');
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100"
                          >
                            <div className="text-sm font-medium text-gray-900">
                              {meeting.title}
                            </div>
                            <div className="text-sm text-gray-500">
                              {meeting.scheduled_at ? formatDateForInput(new Date(meeting.scheduled_at)) : 'No date set'}
                            </div>
                          </button>
                        ))}
                        {filteredMeetings.length === 0 && (
                          <div className="px-4 py-2 text-sm text-gray-500">
                            No meetings found
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Tags</h2>
            
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleTagKeyPress}
                  placeholder="Add a tag"
                  className="input flex-1"
                  maxLength={50}
                />
                <button
                  type="button"
                  onClick={addTag}
                  disabled={!newTag.trim()}
                  className="btn-secondary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-2 text-primary-600 hover:text-primary-800"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-800">{errors.submit}</p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary"
            >
              {isLoading ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewTaskPage;