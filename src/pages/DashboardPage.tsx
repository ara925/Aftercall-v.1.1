import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  CheckSquare,
  Clock,
  Plus,
  Video,
  ArrowRight,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { useMeeting } from '../contexts/MeetingContext';
import { useTask } from '../contexts/TaskContext';
import type { Meeting, Task } from '../types';

interface DashboardStats {
  totalMeetings: number;
  upcomingMeetings: number;
  totalTasks: number;
  completedTasks: number;
  teamMembers: number;
  pendingInvitations: number;
}

const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalMeetings: 0,
    upcomingMeetings: 0,
    totalTasks: 0,
    completedTasks: 0,
    teamMembers: 0,
    pendingInvitations: 0
  });
  const [recentMeetings, setRecentMeetings] = useState<Meeting[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<Meeting[]>([]);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { user, profile } = useAuth();
  const { organization, stats: orgStats } = useOrganization();
  const { meetings, getMeetings } = useMeeting();
  const { tasks, getUserTasks, getTaskStats } = useTask();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Load meetings
      await getMeetings(1, 10);
      
      // Load user tasks
      if (user?.id) {
        await getUserTasks(user.id, { limit: 5 });
        const taskStats = await getTaskStats(user.id);
        
        setStats(prev => ({
          ...prev,
          totalTasks: taskStats.total,
          completedTasks: taskStats.completed
        }));
      }
      
      // Set organization stats
      if (orgStats) {
        setStats(prev => ({
          ...prev,
          teamMembers: orgStats.totalMembers,
          pendingInvitations: orgStats.pendingInvitations
        }));
      }
      
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (meetings.length > 0) {
      const now = new Date();
      const recent = meetings
        .filter(meeting => new Date(meeting.scheduled_at) < now)
        .slice(0, 3);
      const upcoming = meetings
        .filter(meeting => new Date(meeting.scheduled_at) > now)
        .slice(0, 3);
      
      setRecentMeetings(recent);
      setUpcomingMeetings(upcoming);
      
      setStats(prev => ({
        ...prev,
        totalMeetings: meetings.length,
        upcomingMeetings: upcoming.length
      }));
    }
  }, [meetings]);

  useEffect(() => {
    if (tasks.length > 0) {
      const recent = tasks
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5);
      setRecentTasks(recent);
    }
  }, [tasks]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTaskPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600';
      case 'in_progress': return 'text-blue-600';
      case 'pending': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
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
              <h1 className="text-2xl font-bold text-gray-900">
                {getGreeting()}, {profile?.first_name || user?.email?.split('@')[0]}!
              </h1>
              <p className="text-gray-600">
                Welcome back to {organization?.name || 'your workspace'}
              </p>
            </div>
            <div className="flex space-x-3">
              <Link to="/meetings/new" className="btn-primary flex items-center gap-2">
                <Video className="h-4 w-4" />
                New Meeting
              </Link>
              <Link to="/tasks/new" className="btn-secondary flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Task
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Meetings</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalMeetings}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold text-gray-900">{stats.upcomingMeetings}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CheckSquare className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Tasks</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.completedTasks}/{stats.totalTasks}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Users className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Team Members</p>
                <p className="text-2xl font-bold text-gray-900">{stats.teamMembers}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Meetings */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Recent Meetings</h2>
                <Link to="/meetings" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                  View all
                </Link>
              </div>
            </div>
            <div className="p-6">
              {recentMeetings.length > 0 ? (
                <div className="space-y-4">
                  {recentMeetings.map((meeting) => (
                    <div key={meeting.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Video className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{meeting.title}</p>
                          <p className="text-sm text-gray-600">{formatDate(meeting.scheduled_at)}</p>
                        </div>
                      </div>
                      <Link
                        to={`/meetings/${meeting.id}`}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Video className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600">No recent meetings</p>
                  <Link to="/meetings/new" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    Schedule your first meeting
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Meetings */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Meetings</h2>
                <Link to="/meetings" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                  View all
                </Link>
              </div>
            </div>
            <div className="p-6">
              {upcomingMeetings.length > 0 ? (
                <div className="space-y-4">
                  {upcomingMeetings.map((meeting) => (
                    <div key={meeting.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <Clock className="h-4 w-4 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{meeting.title}</p>
                          <p className="text-sm text-gray-600">{formatDate(meeting.scheduled_at)}</p>
                        </div>
                      </div>
                      <Link
                        to={`/meetings/${meeting.id}`}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600">No upcoming meetings</p>
                  <Link to="/meetings/new" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    Schedule a meeting
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="mt-8">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Recent Tasks</h2>
                <Link to="/tasks" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                  View all
                </Link>
              </div>
            </div>
            <div className="p-6">
              {recentTasks.length > 0 ? (
                <div className="space-y-4">
                  {recentTasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <CheckSquare className={`h-4 w-4 ${getTaskStatusColor(task.status)}`} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{task.title}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTaskPriorityColor(task.priority)}`}>
                              {task.priority}
                            </span>
                            {task.due_date && (
                              <span className="text-xs text-gray-600">
                                Due: {formatDate(task.due_date)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Link
                        to={`/tasks/${task.id}`}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600">No recent tasks</p>
                  <Link to="/tasks/new" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    Create your first task
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link
                to="/meetings/new"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors"
              >
                <Video className="h-8 w-8 text-primary-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Schedule Meeting</p>
                  <p className="text-sm text-gray-600">Create a new meeting</p>
                </div>
              </Link>
              
              <Link
                to="/organization/members"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors"
              >
                <Users className="h-8 w-8 text-primary-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Invite Members</p>
                  <p className="text-sm text-gray-600">Add team members</p>
                </div>
              </Link>
              
              <Link
                to="/organization/settings"
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors"
              >
                <BarChart3 className="h-8 w-8 text-primary-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">View Analytics</p>
                  <p className="text-sm text-gray-600">Organization insights</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;