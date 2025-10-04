import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Building2,
  Calendar,
  CheckSquare,
  TrendingUp,
  Activity,
  Settings,
  BarChart3,
  Download,
  RefreshCw,
  Eye,
  UserCheck,
  Database,
  Shield,
  Mail,
  X,
  Send
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useMeeting } from '../../contexts/MeetingContext';
import { useTask } from '../../contexts/TaskContext';
import { formatDate, isThisWeek } from '../../utils/dateUtils';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalMeetings: number;
  totalTasks: number;
  storageUsed: number;
  storageLimit: number;
  weeklyGrowth: {
    users: number;
    meetings: number;
    tasks: number;
  };
}

interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  responseTime: number;
  errorRate: number;
  lastBackup: string;
}

interface RecentActivity {
  id: string;
  type: 'user_joined' | 'meeting_created' | 'task_completed' | 'organization_updated';
  description: string;
  user: string;
  timestamp: string;
}

const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { organization, members } = useOrganization();
  const { meetings } = useMeeting();
  const { tasks } = useTask();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [announcementData, setAnnouncementData] = useState({
    title: '',
    message: '',
    priority: 'normal' as 'low' | 'normal' | 'high',
    sendEmail: true,
    sendPush: true
  });
  const [adminStats, setAdminStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalMeetings: 0,
    totalTasks: 0,
    storageUsed: 0,
    storageLimit: 10000, // 10GB in MB
    weeklyGrowth: {
      users: 0,
      meetings: 0,
      tasks: 0
    }
  });

  const [systemHealth] = useState<SystemHealth>({
    status: 'healthy',
    uptime: 99.9,
    responseTime: 120,
    errorRate: 0.1,
    lastBackup: new Date().toISOString()
  });

  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);

  useEffect(() => {
    loadAdminData();
  }, [timeRange, members, meetings, tasks]);

  const loadAdminData = async () => {
    setIsLoading(true);
    try {
      // Calculate stats from existing data
      const stats: AdminStats = {
        totalUsers: members.length,
        activeUsers: members.filter(member => 
          member.last_seen && isThisWeek(member.last_seen)
        ).length,
        totalMeetings: meetings.length,
        totalTasks: tasks.length,
        storageUsed: Math.floor(Math.random() * 5000), // Mock data
        storageLimit: 10000,
        weeklyGrowth: {
          users: Math.floor(Math.random() * 10),
          meetings: meetings.filter(meeting => 
            meeting.created_at && isThisWeek(meeting.created_at)
          ).length,
          tasks: tasks.filter(task => 
            task.created_at && isThisWeek(task.created_at)
          ).length
        }
      };

      setAdminStats(stats);

      // Generate recent activity
      const activity: RecentActivity[] = [
        {
          id: '1',
          type: 'user_joined',
          description: 'New user joined the organization',
          user: 'John Doe',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '2',
          type: 'meeting_created',
          description: 'Created "Q4 Planning Meeting"',
          user: 'Jane Smith',
          timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '3',
          type: 'task_completed',
          description: 'Completed "Update documentation"',
          user: 'Mike Johnson',
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
        }
      ];

      setRecentActivity(activity);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportData = async () => {
    try {
      const data = {
        organization: organization?.name,
        stats: adminStats,
        members: members.length,
        meetings: meetings.length,
        tasks: tasks.length,
        exported_at: new Date().toISOString(),
        exported_by: user?.email
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin-report-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export data:', error);
    }
  };

  const handleSendAnnouncement = async () => {
    try {
      // In a real app, this would send the announcement via API
      console.log('Sending announcement:', announcementData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Reset form and close modal
      setAnnouncementData({
        title: '',
        message: '',
        priority: 'normal',
        sendEmail: true,
        sendPush: true
      });
      setShowAnnouncementModal(false);
      
      // Show success message (in a real app, you'd use a toast notification)
      alert('Announcement sent successfully!');
    } catch (error) {
      console.error('Failed to send announcement:', error);
      alert('Failed to send announcement. Please try again.');
    }
  };

  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'user_joined':
        return <UserCheck className="h-4 w-4 text-green-600" />;
      case 'meeting_created':
        return <Calendar className="h-4 w-4 text-blue-600" />;
      case 'task_completed':
        return <CheckSquare className="h-4 w-4 text-purple-600" />;
      case 'organization_updated':
        return <Building2 className="h-4 w-4 text-orange-600" />;
      default:
        return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  const getHealthStatusColor = (status: SystemHealth['status']) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-gray-600">Monitor and manage your organization</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="input-field w-32"
                >
                  <option value="24h">Last 24h</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
                <button
                  onClick={loadAdminData}
                  className="btn-secondary flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </button>
                <button
                  onClick={exportData}
                  className="btn-primary flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export Report
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* System Health */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-gray-900">System Health</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getHealthStatusColor(systemHealth.status)}`}>
                {systemHealth.status.charAt(0).toUpperCase() + systemHealth.status.slice(1)}
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{systemHealth.uptime}%</div>
                <div className="text-sm text-gray-600">Uptime</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{systemHealth.responseTime}ms</div>
                <div className="text-sm text-gray-600">Response Time</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{systemHealth.errorRate}%</div>
                <div className="text-sm text-gray-600">Error Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {formatDate(systemHealth.lastBackup).split(' ')[0]}
                </div>
                <div className="text-sm text-gray-600">Last Backup</div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <div className="flex items-center">
                  <p className="text-2xl font-bold text-gray-900">{adminStats.totalUsers}</p>
                  {adminStats.weeklyGrowth.users > 0 && (
                    <span className="ml-2 text-sm text-green-600 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +{adminStats.weeklyGrowth.users}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Users</p>
                <div className="flex items-center">
                  <p className="text-2xl font-bold text-gray-900">{adminStats.activeUsers}</p>
                  <span className="ml-2 text-sm text-gray-500">
                    ({Math.round((adminStats.activeUsers / adminStats.totalUsers) * 100)}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Meetings</p>
                <div className="flex items-center">
                  <p className="text-2xl font-bold text-gray-900">{adminStats.totalMeetings}</p>
                  {adminStats.weeklyGrowth.meetings > 0 && (
                    <span className="ml-2 text-sm text-green-600 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +{adminStats.weeklyGrowth.meetings}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <CheckSquare className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Tasks</p>
                <div className="flex items-center">
                  <p className="text-2xl font-bold text-gray-900">{adminStats.totalTasks}</p>
                  {adminStats.weeklyGrowth.tasks > 0 && (
                    <span className="ml-2 text-sm text-green-600 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +{adminStats.weeklyGrowth.tasks}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Storage Usage */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Storage Usage</h3>
              <Database className="h-5 w-5 text-gray-400" />
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Used</span>
                  <span className="text-gray-900">
                    {(adminStats.storageUsed / 1000).toFixed(1)}GB / {(adminStats.storageLimit / 1000).toFixed(0)}GB
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(adminStats.storageUsed / adminStats.storageLimit) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Meeting recordings</span>
                  <span className="text-gray-900">{(adminStats.storageUsed * 0.6 / 1000).toFixed(1)}GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">File uploads</span>
                  <span className="text-gray-900">{(adminStats.storageUsed * 0.3 / 1000).toFixed(1)}GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Other data</span>
                  <span className="text-gray-900">{(adminStats.storageUsed * 0.1 / 1000).toFixed(1)}GB</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
              <Activity className="h-5 w-5 text-gray-400" />
            </div>
            
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900">{activity.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">{activity.user}</span>
                      <span className="text-xs text-gray-400">•</span>
                      <span className="text-xs text-gray-500">
                        {formatDate(activity.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-4 pt-4 border-t">
              <button className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
                <Eye className="h-3 w-3" />
                View all activity
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
              <Settings className="h-5 w-5 text-gray-400" />
            </div>
            
            <div className="space-y-3">
              <button 
                onClick={() => navigate('/admin/users')}
                className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-blue-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Manage Users</div>
                    <div className="text-xs text-gray-500">Add, remove, or update user roles</div>
                  </div>
                </div>
              </button>
              
              <button 
                onClick={() => navigate('/admin/settings')}
                className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-green-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Security Settings</div>
                    <div className="text-xs text-gray-500">Configure security policies</div>
                  </div>
                </div>
              </button>
              
              <button 
                onClick={() => navigate('/admin/analytics')}
                className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Analytics</div>
                    <div className="text-xs text-gray-500">View detailed reports</div>
                  </div>
                </div>
              </button>
              
              <button 
                onClick={() => setShowAnnouncementModal(true)}
                className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-orange-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Send Announcement</div>
                    <div className="text-xs text-gray-500">Notify all organization members</div>
                  </div>
                </div>
              </button>
              
              <button 
                onClick={() => navigate('/admin/audit')}
                className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-indigo-600" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Audit Logs</div>
                    <div className="text-xs text-gray-500">View system activity logs</div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* User Management Preview */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Recent Users</h3>
              <button 
                onClick={() => navigate('/admin/users')}
                className="text-primary-600 hover:text-primary-700"
              >
                View all users
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Active
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {members.slice(0, 5).map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          {member.avatar_url ? (
                            <img
                              className="h-8 w-8 rounded-full"
                              src={member.avatar_url}
                              alt={`${member.first_name} ${member.last_name}`}
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-600">
                                {member.first_name?.[0]}{member.last_name?.[0]}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {member.first_name} {member.last_name}
                          </div>
                          <div className="text-sm text-gray-500">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {member.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.last_seen ? formatDate(member.last_seen) : 'Never'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        member.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {member.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button className="text-primary-600 hover:text-primary-900 mr-3">
                        Edit
                      </button>
                      <button className="text-red-600 hover:text-red-900">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Announcement Modal */}
      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Send Announcement</h3>
                <button
                  onClick={() => setShowAnnouncementModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={announcementData.title}
                  onChange={(e) => setAnnouncementData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Announcement title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message
                </label>
                <textarea
                  value={announcementData.message}
                  onChange={(e) => setAnnouncementData(prev => ({ ...prev, message: e.target.value }))}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Your announcement message..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={announcementData.priority}
                  onChange={(e) => setAnnouncementData(prev => ({ ...prev, priority: e.target.value as 'low' | 'normal' | 'high' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={announcementData.sendEmail}
                    onChange={(e) => setAnnouncementData(prev => ({ ...prev, sendEmail: e.target.checked }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Send email notification</span>
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={announcementData.sendPush}
                    onChange={(e) => setAnnouncementData(prev => ({ ...prev, sendPush: e.target.checked }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Send push notification</span>
                </label>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowAnnouncementModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSendAnnouncement}
                disabled={!announcementData.title || !announcementData.message}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                Send Announcement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;