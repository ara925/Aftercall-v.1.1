import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Video,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  ChevronDown
} from 'lucide-react';
import { useMeeting } from '../../contexts/MeetingContext';
import { useAuth } from '../../contexts/AuthContext';
import type { Meeting } from '../../types';

type FilterStatus = 'all' | 'upcoming' | 'completed' | 'in_progress';
type SortBy = 'date' | 'title' | 'duration';
type SortOrder = 'asc' | 'desc';

const MeetingListPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMeetings, setSelectedMeetings] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);

  const { meetings, isLoading, getMeetings, deleteMeeting } = useMeeting();
  const { user } = useAuth();

  useEffect(() => {
    loadMeetings();
  }, [filterStatus, sortBy, sortOrder]);

  const loadMeetings = async () => {
    const filters: any = {};
    
    if (filterStatus !== 'all') {
      filters.status = filterStatus;
    }
    
    await getMeetings(1, 50, filters);
  };

  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meeting.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterStatus === 'all') return matchesSearch;
    
    const now = new Date();
    const meetingDate = new Date(meeting.scheduled_at);
    
    switch (filterStatus) {
      case 'upcoming':
        return matchesSearch && meetingDate > now && meeting.status !== 'completed';
      case 'completed':
        return matchesSearch && meeting.status === 'completed';
      case 'in_progress':
        return matchesSearch && meeting.status === 'in_progress';
      default:
        return matchesSearch;
    }
  });

  const handleSelectMeeting = (meetingId: string) => {
    setSelectedMeetings(prev => 
      prev.includes(meetingId)
        ? prev.filter(id => id !== meetingId)
        : [...prev, meetingId]
    );
  };

  const handleSelectAll = () => {
    if (selectedMeetings.length === filteredMeetings.length) {
      setSelectedMeetings([]);
    } else {
      setSelectedMeetings(filteredMeetings.map(m => m.id));
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedMeetings.length} meetings?`)) {
      try {
        await Promise.all(selectedMeetings.map(id => deleteMeeting(id)));
        setSelectedMeetings([]);
        setShowBulkActions(false);
      } catch (error) {
        console.error('Failed to delete meetings:', error);
      }
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getStatusColor = (meeting: Meeting) => {
    const now = new Date();
    const meetingDate = new Date(meeting.scheduled_at);
    
    if (meeting.status === 'completed') {
      return 'bg-green-100 text-green-800';
    } else if (meeting.status === 'in_progress') {
      return 'bg-blue-100 text-blue-800';
    } else if (meetingDate < now) {
      return 'bg-red-100 text-red-800';
    } else {
      return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusText = (meeting: Meeting) => {
    const now = new Date();
    const meetingDate = new Date(meeting.scheduled_at);
    
    if (meeting.status === 'completed') {
      return 'Completed';
    } else if (meeting.status === 'in_progress') {
      return 'In Progress';
    } else if (meetingDate < now) {
      return 'Missed';
    } else {
      return 'Upcoming';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading meetings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Meetings</h1>
              <p className="text-gray-600">
                Manage and view all your meetings
              </p>
            </div>
            <Link to="/meetings/new" className="btn-primary flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Meeting
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search meetings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10"
                />
              </div>
              
              {/* Filter Toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
                <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
            </div>
            
            {/* Expanded Filters */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                      className="input"
                    >
                      <option value="all">All Meetings</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sort By
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortBy)}
                      className="input"
                    >
                      <option value="date">Date</option>
                      <option value="title">Title</option>
                      <option value="duration">Duration</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Order
                    </label>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                      className="input"
                    >
                      <option value="desc">Newest First</option>
                      <option value="asc">Oldest First</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedMeetings.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-700">
                {selectedMeetings.length} meeting(s) selected
              </span>
              <div className="flex space-x-2">
                <button
                  onClick={handleBulkDelete}
                  className="btn-secondary text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete Selected
                </button>
                <button
                  onClick={() => setSelectedMeetings([])}
                  className="btn-secondary"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Meetings List */}
        <div className="bg-white rounded-lg shadow">
          {filteredMeetings.length > 0 ? (
            <>
              {/* Table Header */}
              <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedMeetings.length === filteredMeetings.length}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="ml-3 text-sm font-medium text-gray-700">Select All</span>
                </div>
              </div>
              
              {/* Meetings */}
              <div className="divide-y divide-gray-200">
                {filteredMeetings.map((meeting) => (
                  <div key={meeting.id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <input
                          type="checkbox"
                          checked={selectedMeetings.includes(meeting.id)}
                          onChange={() => handleSelectMeeting(meeting.id)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                        
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-medium text-gray-900">
                              {meeting.title}
                            </h3>
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(meeting)}`}>
                              {getStatusText(meeting)}
                            </span>
                          </div>
                          
                          <div className="mt-1 flex items-center space-x-4 text-sm text-gray-600">
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1" />
                              {formatDate(meeting.scheduled_at)}
                            </div>
                            
                            {meeting.duration && (
                              <div className="flex items-center">
                                <Clock className="h-4 w-4 mr-1" />
                                {formatDuration(meeting.duration)}
                              </div>
                            )}
                            
                            <div className="flex items-center">
                              <Users className="h-4 w-4 mr-1" />
                              {meeting.participants?.length || 0} participants
                            </div>
                          </div>
                          
                          {meeting.description && (
                            <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                              {meeting.description}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/meetings/${meeting.id}`}
                          className="btn-secondary flex items-center gap-1"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Link>
                        
                        <Link
                          to={`/meetings/${meeting.id}/edit`}
                          className="btn-secondary flex items-center gap-1"
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </Link>
                        
                        {meeting.recording_url && (
                          <a
                            href={meeting.recording_url}
                            download
                            className="btn-secondary flex items-center gap-1"
                          >
                            <Download className="h-4 w-4" />
                            Download
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Video className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm || filterStatus !== 'all' ? 'No meetings found' : 'No meetings yet'}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || filterStatus !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Get started by scheduling your first meeting'}
              </p>
              <Link to="/meetings/new" className="btn-primary">
                Schedule Meeting
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetingListPage;