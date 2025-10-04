import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  Calendar,
  User,
  Users,
  Tag,
  AlertTriangle,
  Plus
} from 'lucide-react';
import { useTask } from '../../contexts/TaskContext';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useMeeting } from '../../contexts/MeetingContext';
import type { TaskPriority, TaskStatus } from '../../types';
import { formatDateForInput, formatTimeForInput } from '../../utils/dateUtils';

interface FormData {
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

const EditTaskPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { members } = useOrganization();
  const { meetings } = useMeeting();
  const {
    currentTask,
    isLoading,
    error,
    getTask,
    updateTask
  } = useTask();

  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending',
    due_date: '',
    due_time: '',
    assigned_to: '',
    meeting_id: '',
    tags: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [meetingSearch, setMeetingSearch] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [showMeetingDropdown, setShowMeetingDropdown] = useState(false);

  useEffect(() => {
    if (id) {
      getTask(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentTask) {
      const dueDate = currentTask.due_date ? new Date(currentTask.due_date) : null;
      
      setFormData({
        title: currentTask.title,
        description: currentTask.description || '',
        priority: currentTask.priority,
        status: currentTask.status,
        due_date: dueDate ? formatDateForInput(dueDate) : '',
        due_time: dueDate ? formatTimeForInput(dueDate) : '',
        assigned_to: currentTask.assigned_to || '',
        meeting_id: currentTask.meeting_id || '',
        tags: currentTask.tags || []
      });
    }
  }, [currentTask]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (formData.due_date && !formData.due_time) {
      newErrors.due_time = 'Time is required when date is set';
    }

    if (formData.due_time && !formData.due_date) {
      newErrors.due_date = 'Date is required when time is set';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !currentTask) return;

    setIsSubmitting(true);
    try {
      const dueDateTime = formData.due_date && formData.due_time 
        ? new Date(`${formData.due_date}T${formData.due_time}`).toISOString()
        : null;

      await updateTask(currentTask.id, {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        priority: formData.priority,
        status: formData.status,
        due_date: dueDateTime,
        assigned_to: formData.assigned_to || null,
        meeting_id: formData.meeting_id || null,
        tags: formData.tags.length > 0 ? formData.tags : null
      });

      navigate(`/tasks/${currentTask.id}`);
    } catch (err) {
      console.error('Failed to update task:', err);
      setErrors({ submit: 'Failed to update task. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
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

  const canEdit = currentTask && (
    currentTask.created_by === user?.id || 
    currentTask.assigned_to === user?.id ||
    user?.role === 'admin' ||
    user?.role === 'owner'
  );

  if (isLoading && !currentTask) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading task...</p>
        </div>
      </div>
    );
  }

  if (error || !currentTask || !canEdit) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {!currentTask ? 'Task Not Found' : 'Access Denied'}
          </h2>
          <p className="text-gray-600 mb-6">
            {!currentTask 
              ? "The task you're looking for doesn't exist."
              : "You don't have permission to edit this task."
            }
          </p>
          <Link to="/tasks" className="btn-primary">
            Back to Tasks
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
            <div className="flex items-center">
              <Link
                to={`/tasks/${currentTask.id}`}
                className="mr-4 p-2 text-gray-400 hover:text-gray-600"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Edit Task</h1>
                <p className="text-gray-600">Update task details and settings</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Basic Information</h2>
            
            <div className="grid grid-cols-1 gap-6">
              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className={`input-field ${errors.title ? 'border-red-300' : ''}`}
                  placeholder="Enter task title"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  id="description"
                  rows={4}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="input-field"
                  placeholder="Enter task description"
                />
              </div>
            </div>
          </div>

          {/* Task Settings */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Task Settings</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Priority */}
              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  id="priority"
                  value={formData.priority}
                  onChange={(e) => handleInputChange('priority', e.target.value as TaskPriority)}
                  className="input-field"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => handleInputChange('status', e.target.value as TaskStatus)}
                  className="input-field"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Due Date */}
              <div>
                <label htmlFor="due_date" className="block text-sm font-medium text-gray-700 mb-2">
                  Due Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    id="due_date"
                    value={formData.due_date}
                    onChange={(e) => handleInputChange('due_date', e.target.value)}
                    className={`input-field ${errors.due_date ? 'border-red-300' : ''}`}
                  />
                  <Calendar className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>
                {errors.due_date && (
                  <p className="mt-1 text-sm text-red-600">{errors.due_date}</p>
                )}
              </div>

              {/* Due Time */}
              <div>
                <label htmlFor="due_time" className="block text-sm font-medium text-gray-700 mb-2">
                  Due Time
                </label>
                <input
                  type="time"
                  id="due_time"
                  value={formData.due_time}
                  onChange={(e) => handleInputChange('due_time', e.target.value)}
                  className={`input-field ${errors.due_time ? 'border-red-300' : ''}`}
                />
                {errors.due_time && (
                  <p className="mt-1 text-sm text-red-600">{errors.due_time}</p>
                )}
              </div>
            </div>
          </div>

          {/* Assignment and Relations */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Assignment & Relations</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Assigned To */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assigned To
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={selectedMember ? 
                      (selectedMember.profile?.full_name || selectedMember.profile?.email || '') : 
                      memberSearch
                    }
                    onChange={(e) => {
                      setMemberSearch(e.target.value);
                      setShowMemberDropdown(true);
                      if (!e.target.value) {
                        handleInputChange('assigned_to', '');
                      }
                    }}
                    onFocus={() => setShowMemberDropdown(true)}
                    className="input-field pr-10"
                    placeholder="Search for a team member"
                  />
                  <User className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
                  
                  {showMemberDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                      <div className="p-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleInputChange('assigned_to', '');
                            setMemberSearch('');
                            setShowMemberDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm text-gray-500"
                        >
                          Unassigned
                        </button>
                        {filteredMembers.map((member) => (
                          <button
                            key={member.user_id}
                            type="button"
                            onClick={() => {
                              handleInputChange('assigned_to', member.user_id);
                              setMemberSearch('');
                              setShowMemberDropdown(false);
                            }}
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
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Related Meeting */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Related Meeting
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={selectedMeeting ? selectedMeeting.title : meetingSearch}
                    onChange={(e) => {
                      setMeetingSearch(e.target.value);
                      setShowMeetingDropdown(true);
                      if (!e.target.value) {
                        handleInputChange('meeting_id', '');
                      }
                    }}
                    onFocus={() => setShowMeetingDropdown(true)}
                    className="input-field pr-10"
                    placeholder="Search for a meeting"
                  />
                  <Users className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
                  
                  {showMeetingDropdown && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                      <div className="p-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleInputChange('meeting_id', '');
                            setMeetingSearch('');
                            setShowMeetingDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm text-gray-500"
                        >
                          No meeting
                        </button>
                        {filteredMeetings.map((meeting) => (
                          <button
                            key={meeting.id}
                            type="button"
                            onClick={() => {
                              handleInputChange('meeting_id', meeting.id);
                              setMeetingSearch('');
                              setShowMeetingDropdown(false);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                          >
                            <div>
                              <div className="font-medium">{meeting.title}</div>
                              <div className="text-gray-500 text-xs">
                                {new Date(meeting.scheduled_at).toLocaleDateString()}
                              </div>
                            </div>
                          </button>
                        ))}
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
              {/* Add Tag */}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={(e) => handleKeyPress(e, addTag)}
                    className="input-field pr-10"
                    placeholder="Add a tag"
                  />
                  <Tag className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={addTag}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>

              {/* Current Tags */}
              {formData.tags.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Current Tags</p>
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
                </div>
              )}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-4">
            <Link
              to={`/tasks/${currentTask.id}`}
              className="btn-secondary"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Update Task
                </>
              )}
            </button>
          </div>

          {errors.submit && (
            <div className="text-center">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}
        </form>
      </div>

      {/* Click outside handlers */}
      {(showMemberDropdown || showMeetingDropdown) && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => {
            setShowMemberDropdown(false);
            setShowMeetingDropdown(false);
          }}
        />
      )}
    </div>
  );
};

export default EditTaskPage;