import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Link as LinkIcon,
  FileText,
  Play,
  Square,
  Edit,
  Trash2,
  Share2,
  Download,
  Upload,
  MessageSquare,
  CheckCircle,
  XCircle,
  AlertCircle,
  Copy,
  ExternalLink
} from 'lucide-react';
import { useMeeting } from '../../contexts/MeetingContext';
import { useAuth } from '../../contexts/AuthContext';
import type { Meeting, MeetingParticipant, Task } from '../../types';
import { formatDate, formatDuration } from '../../utils/dateUtils';

const MeetingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    getMeetingById,
    updateMeeting,
    deleteMeeting,
    startMeeting,
    endMeeting,
    uploadRecording,
    generateSummary,
    addParticipant,
    removeParticipant,
    updateParticipantStatus
  } = useMeeting();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [participants, setParticipants] = useState<MeetingParticipant[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'participants' | 'tasks' | 'recording'>('overview');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [recordingFile, setRecordingFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [newParticipantEmail, setNewParticipantEmail] = useState('');
  const [isAddingParticipant, setIsAddingParticipant] = useState(false);

  useEffect(() => {
    if (id) {
      loadMeeting();
    }
  }, [id]);

  const loadMeeting = async () => {
    if (!id) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const meetingData = await getMeetingById(id);
      setMeeting(meetingData.meeting);
      setParticipants(meetingData.participants || []);
      setTasks(meetingData.tasks || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load meeting');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartMeeting = async () => {
    if (!meeting) return;
    
    setIsStarting(true);
    try {
      await startMeeting(meeting.id);
      await loadMeeting();
    } catch (err: any) {
      setError(err.message || 'Failed to start meeting');
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndMeeting = async () => {
    if (!meeting) return;
    
    setIsEnding(true);
    try {
      await endMeeting(meeting.id);
      await loadMeeting();
    } catch (err: any) {
      setError(err.message || 'Failed to end meeting');
    } finally {
      setIsEnding(false);
    }
  };

  const handleDeleteMeeting = async () => {
    if (!meeting) return;
    
    try {
      await deleteMeeting(meeting.id);
      navigate('/meetings');
    } catch (err: any) {
      setError(err.message || 'Failed to delete meeting');
    }
  };

  const handleRecordingUpload = async () => {
    if (!meeting || !recordingFile) return;
    
    setIsUploading(true);
    try {
      await uploadRecording(meeting.id, recordingFile);
      await loadMeeting();
      setRecordingFile(null);
    } catch (err: any) {
      setError(err.message || 'Failed to upload recording');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!meeting) return;
    
    setIsGeneratingSummary(true);
    try {
      await generateSummary(meeting.id);
      await loadMeeting();
    } catch (err: any) {
      setError(err.message || 'Failed to generate summary');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleAddParticipant = async () => {
    if (!meeting || !newParticipantEmail.trim()) return;
    
    setIsAddingParticipant(true);
    try {
      await addParticipant(meeting.id, newParticipantEmail.trim());
      await loadMeeting();
      setNewParticipantEmail('');
    } catch (err: any) {
      setError(err.message || 'Failed to add participant');
    } finally {
      setIsAddingParticipant(false);
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!meeting) return;
    
    try {
      await removeParticipant(meeting.id, participantId);
      await loadMeeting();
    } catch (err: any) {
      setError(err.message || 'Failed to remove participant');
    }
  };

  const handleUpdateParticipantStatus = async (participantId: string, status: 'accepted' | 'declined') => {
    if (!meeting) return;
    
    try {
      await updateParticipantStatus(meeting.id, participantId, status);
      await loadMeeting();
    } catch (err: any) {
      setError(err.message || 'Failed to update participant status');
    }
  };

  const copyPublicLink = () => {
    if (meeting?.public_token) {
      const publicUrl = `${window.location.origin}/public/meeting/${meeting.public_token}`;
      navigator.clipboard.writeText(publicUrl);
      // You could add a toast notification here
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'text-blue-600 bg-blue-100';
      case 'in_progress': return 'text-green-600 bg-green-100';
      case 'completed': return 'text-gray-600 bg-gray-100';
      case 'cancelled': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getParticipantStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'declined': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending': return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const canEdit = meeting && (meeting.created_by === user?.id || participants.some(p => p.user_id === user?.id && p.role === 'host'));
  const canStart = meeting && meeting.status === 'scheduled' && canEdit;
  const canEnd = meeting && meeting.status === 'in_progress' && canEdit;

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
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Meeting Not Found</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link to="/meetings" className="btn-primary">
            Back to Meetings
          </Link>
        </div>
      </div>
    );
  }

  if (!meeting) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{meeting.title}</h1>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(meeting.status)}`}>
                  {meeting.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDate(meeting.scheduled_at)}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatDuration(meeting.duration)}
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {participants.length} participants
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {canStart && (
                <button
                  onClick={handleStartMeeting}
                  disabled={isStarting}
                  className="btn-primary flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  {isStarting ? 'Starting...' : 'Start Meeting'}
                </button>
              )}
              
              {canEnd && (
                <button
                  onClick={handleEndMeeting}
                  disabled={isEnding}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Square className="h-4 w-4" />
                  {isEnding ? 'Ending...' : 'End Meeting'}
                </button>
              )}
              
              {meeting.is_public && meeting.public_token && (
                <button
                  onClick={copyPublicLink}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Share2 className="h-4 w-4" />
                  Share
                </button>
              )}
              
              {canEdit && (
                <div className="flex items-center gap-2">
                  <Link
                    to={`/meetings/${meeting.id}/edit`}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Link>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="btn-secondary text-red-600 hover:text-red-700 flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-red-50 border border-red-200 rounded-md p-3 flex items-center gap-2 text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', label: 'Overview', icon: FileText },
              { id: 'participants', label: 'Participants', icon: Users },
              { id: 'tasks', label: 'Tasks', icon: CheckCircle },
              { id: 'recording', label: 'Recording', icon: Play }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Description */}
              {meeting.description && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Description</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{meeting.description}</p>
                </div>
              )}

              {/* Summary */}
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-medium text-gray-900">Meeting Summary</h3>
                  {meeting.status === 'completed' && !meeting.summary && (
                    <button
                      onClick={handleGenerateSummary}
                      disabled={isGeneratingSummary}
                      className="btn-secondary text-sm"
                    >
                      {isGeneratingSummary ? 'Generating...' : 'Generate Summary'}
                    </button>
                  )}
                </div>
                {meeting.summary ? (
                  <p className="text-gray-700 whitespace-pre-wrap">{meeting.summary}</p>
                ) : (
                  <p className="text-gray-500 italic">
                    {meeting.status === 'completed' 
                      ? 'No summary available. Click "Generate Summary" to create one.'
                      : 'Summary will be available after the meeting is completed.'
                    }
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {/* Meeting Details */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Meeting Details</h3>
                <div className="space-y-3">
                  {meeting.location && (
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-700">{meeting.location}</span>
                    </div>
                  )}
                  
                  {meeting.meeting_url && (
                    <div className="flex items-center gap-3">
                      <LinkIcon className="h-4 w-4 text-gray-400" />
                      <a
                        href={meeting.meeting_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                      >
                        Join Meeting
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-700">
                      {meeting.started_at && meeting.ended_at
                        ? `${formatDuration(new Date(meeting.ended_at).getTime() - new Date(meeting.started_at).getTime())} actual duration`
                        : `${formatDuration(meeting.duration)} scheduled duration`
                      }
                    </span>
                  </div>
                  
                  {meeting.is_public && (
                    <div className="flex items-center gap-3">
                      <Share2 className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-700">Public meeting</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Stats */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Stats</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Participants</span>
                    <span className="text-sm font-medium text-gray-900">{participants.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Tasks</span>
                    <span className="text-sm font-medium text-gray-900">{tasks.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Completed Tasks</span>
                    <span className="text-sm font-medium text-gray-900">
                      {tasks.filter(t => t.status === 'completed').length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'participants' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Participants</h3>
                {canEdit && (
                  <div className="flex items-center gap-3">
                    <input
                      type="email"
                      value={newParticipantEmail}
                      onChange={(e) => setNewParticipantEmail(e.target.value)}
                      placeholder="Add participant email"
                      className="input text-sm"
                    />
                    <button
                      onClick={handleAddParticipant}
                      disabled={isAddingParticipant || !newParticipantEmail.trim()}
                      className="btn-primary text-sm"
                    >
                      {isAddingParticipant ? 'Adding...' : 'Add'}
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="divide-y divide-gray-200">
              {participants.map((participant) => (
                <div key={participant.id} className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-700">
                        {participant.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{participant.email}</p>
                      <p className="text-sm text-gray-500 capitalize">{participant.role}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {getParticipantStatusIcon(participant.status)}
                      <span className="text-sm text-gray-600 capitalize">{participant.status}</span>
                    </div>
                    
                    {canEdit && participant.user_id !== user?.id && (
                      <button
                        onClick={() => handleRemoveParticipant(participant.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Meeting Tasks</h3>
                <Link
                  to={`/tasks/new?meeting=${meeting.id}`}
                  className="btn-primary text-sm"
                >
                  Add Task
                </Link>
              </div>
            </div>
            
            {tasks.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {tasks.map((task) => (
                  <div key={task.id} className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{task.title}</h4>
                        {task.description && (
                          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span className={`px-2 py-1 rounded-full ${
                            task.status === 'completed' ? 'bg-green-100 text-green-800' :
                            task.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {task.status.replace('_', ' ')}
                          </span>
                          {task.due_date && (
                            <span>Due: {formatDate(task.due_date)}</span>
                          )}
                        </div>
                      </div>
                      <Link
                        to={`/tasks/${task.id}`}
                        className="text-primary-600 hover:text-primary-700 text-sm"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-gray-500">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No tasks created for this meeting yet.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'recording' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Meeting Recording</h3>
            
            {meeting.recording_url ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Play className="h-5 w-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">Recording Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={meeting.recording_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary text-sm flex items-center gap-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                      View
                    </a>
                    <a
                      href={meeting.recording_url}
                      download
                      className="btn-secondary text-sm flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </a>
                  </div>
                </div>
              </div>
            ) : canEdit ? (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">Upload Recording</h4>
                  <p className="text-gray-600 mb-4">Upload the meeting recording file</p>
                  
                  <input
                    type="file"
                    accept="video/*,audio/*"
                    onChange={(e) => setRecordingFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="recording-upload"
                  />
                  <label
                    htmlFor="recording-upload"
                    className="btn-secondary cursor-pointer"
                  >
                    Choose File
                  </label>
                  
                  {recordingFile && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">Selected: {recordingFile.name}</p>
                      <button
                        onClick={handleRecordingUpload}
                        disabled={isUploading}
                        className="btn-primary mt-2 text-sm"
                      >
                        {isUploading ? 'Uploading...' : 'Upload Recording'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <Play className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No recording available for this meeting.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Delete Meeting</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this meeting? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteMeeting}
                className="btn-primary bg-red-600 hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeetingDetailPage;