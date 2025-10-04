import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  CheckSquare,
  Clock,
  Download,
  Filter,
  RefreshCw,
  Eye,
  MessageSquare,
  FileText,
  Activity,
  Target,
  Zap,
  Globe,
  Smartphone,
  Monitor,
  PieChart,
  LineChart
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useMeeting } from '../../contexts/MeetingContext';
import { useTask } from '../../contexts/TaskContext';
import { formatDate, isToday, isThisWeek, isThisMonth } from '../../utils/dateUtils';

interface AnalyticsMetric {
  label: string;
  value: string | number;
  change: number;
  changeType: 'increase' | 'decrease' | 'neutral';
  icon: React.ReactNode;
  color: string;
}

interface ChartData {
  label: string;
  value: number;
  color?: string;
}

interface TimeRange {
  label: string;
  value: string;
  days: number;
}

const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const { organization, members } = useOrganization();
  const { meetings } = useMeeting();
  const { tasks } = useTask();

  const [isLoading, setIsLoading] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d');
  const [selectedMetric, setSelectedMetric] = useState('overview');
  const [showFilters, setShowFilters] = useState(false);

  const timeRanges: TimeRange[] = [
    { label: 'Last 7 days', value: '7d', days: 7 },
    { label: 'Last 30 days', value: '30d', days: 30 },
    { label: 'Last 90 days', value: '90d', days: 90 },
    { label: 'Last 6 months', value: '6m', days: 180 },
    { label: 'Last year', value: '1y', days: 365 }
  ];

  const metricCategories = [
    { label: 'Overview', value: 'overview' },
    { label: 'Users', value: 'users' },
    { label: 'Meetings', value: 'meetings' },
    { label: 'Tasks', value: 'tasks' },
    { label: 'Engagement', value: 'engagement' }
  ];

  // Calculate metrics based on selected time range
  const getDateRange = () => {
    const range = timeRanges.find(r => r.value === selectedTimeRange);
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (range?.days || 30) * 24 * 60 * 60 * 1000);
    return { startDate, endDate };
  };

  const { startDate, endDate } = getDateRange();

  // Filter data by date range
  const filteredMeetings = meetings.filter(meeting => {
    const meetingDate = new Date(meeting.scheduled_at);
    return meetingDate >= startDate && meetingDate <= endDate;
  });

  const filteredTasks = tasks.filter(task => {
    const taskDate = new Date(task.created_at);
    return taskDate >= startDate && taskDate <= endDate;
  });

  // Calculate previous period for comparison
  const previousStartDate = new Date(startDate.getTime() - (endDate.getTime() - startDate.getTime()));
  const previousMeetings = meetings.filter(meeting => {
    const meetingDate = new Date(meeting.scheduled_at);
    return meetingDate >= previousStartDate && meetingDate < startDate;
  });

  const previousTasks = tasks.filter(task => {
    const taskDate = new Date(task.created_at);
    return taskDate >= previousStartDate && taskDate < startDate;
  });

  // Calculate percentage change
  const calculateChange = (current: number, previous: number): { change: number; type: 'increase' | 'decrease' | 'neutral' } => {
    if (previous === 0) return { change: current > 0 ? 100 : 0, type: current > 0 ? 'increase' : 'neutral' };
    const change = ((current - previous) / previous) * 100;
    return {
      change: Math.abs(change),
      type: change > 0 ? 'increase' : change < 0 ? 'decrease' : 'neutral'
    };
  };

  // Overview metrics
  const overviewMetrics: AnalyticsMetric[] = [
    {
      label: 'Total Users',
      value: members.length,
      ...calculateChange(members.length, members.length), // Simplified for demo
      icon: <Users className="h-5 w-5" />,
      color: 'text-blue-600'
    },
    {
      label: 'Meetings Held',
      value: filteredMeetings.length,
      ...calculateChange(filteredMeetings.length, previousMeetings.length),
      icon: <Calendar className="h-5 w-5" />,
      color: 'text-green-600'
    },
    {
      label: 'Tasks Created',
      value: filteredTasks.length,
      ...calculateChange(filteredTasks.length, previousTasks.length),
      icon: <CheckSquare className="h-5 w-5" />,
      color: 'text-purple-600'
    },
    {
      label: 'Completion Rate',
      value: `${Math.round((filteredTasks.filter(t => t.status === 'completed').length / Math.max(filteredTasks.length, 1)) * 100)}%`,
      ...calculateChange(
        filteredTasks.filter(t => t.status === 'completed').length,
        previousTasks.filter(t => t.status === 'completed').length
      ),
      icon: <Target className="h-5 w-5" />,
      color: 'text-orange-600'
    }
  ];

  // User activity data
  const userActivityData: ChartData[] = [
    { label: 'Active Today', value: members.filter(m => m.last_seen && isToday(m.last_seen)).length, color: '#10B981' },
    { label: 'Active This Week', value: members.filter(m => m.last_seen && isThisWeek(m.last_seen)).length, color: '#3B82F6' },
    { label: 'Active This Month', value: members.filter(m => m.last_seen && isThisMonth(m.last_seen)).length, color: '#8B5CF6' },
    { label: 'Inactive', value: members.filter(m => !m.last_seen || !isThisMonth(m.last_seen)).length, color: '#EF4444' }
  ];

  // Meeting status data
  const meetingStatusData: ChartData[] = [
    { label: 'Completed', value: filteredMeetings.filter(m => m.status === 'completed').length, color: '#10B981' },
    { label: 'In Progress', value: filteredMeetings.filter(m => m.status === 'in_progress').length, color: '#F59E0B' },
    { label: 'Scheduled', value: filteredMeetings.filter(m => m.status === 'scheduled').length, color: '#3B82F6' },
    { label: 'Cancelled', value: filteredMeetings.filter(m => m.status === 'cancelled').length, color: '#EF4444' }
  ];

  // Task priority data
  const taskPriorityData: ChartData[] = [
    { label: 'High', value: filteredTasks.filter(t => t.priority === 'high').length, color: '#EF4444' },
    { label: 'Medium', value: filteredTasks.filter(t => t.priority === 'medium').length, color: '#F59E0B' },
    { label: 'Low', value: filteredTasks.filter(t => t.priority === 'low').length, color: '#10B981' }
  ];

  // Department distribution
  const departmentData: ChartData[] = [
    'Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations'
  ].map(dept => ({
    label: dept,
    value: members.filter(m => m.department === dept).length,
    color: `hsl(${Math.random() * 360}, 70%, 50%)`
  })).filter(d => d.value > 0);

  // Generate trend data for the last 30 days
  const generateTrendData = (type: 'meetings' | 'tasks') => {
    const data: ChartData[] = [];
    const now = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      let value = 0;
      if (type === 'meetings') {
        value = meetings.filter(m => {
          const meetingDate = new Date(m.scheduled_at).toISOString().split('T')[0];
          return meetingDate === dateStr;
        }).length;
      } else {
        value = tasks.filter(t => {
          const taskDate = new Date(t.created_at).toISOString().split('T')[0];
          return taskDate === dateStr;
        }).length;
      }
      
      data.push({
        label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value
      });
    }
    
    return data;
  };

  const meetingTrendData = generateTrendData('meetings');
  const taskTrendData = generateTrendData('tasks');

  const exportData = () => {
    const data = {
      timeRange: selectedTimeRange,
      generatedAt: new Date().toISOString(),
      metrics: overviewMetrics,
      userActivity: userActivityData,
      meetingStatus: meetingStatusData,
      taskPriority: taskPriorityData,
      departmentDistribution: departmentData,
      trends: {
        meetings: meetingTrendData,
        tasks: taskTrendData
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${selectedTimeRange}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const refreshData = async () => {
    setIsLoading(true);
    // Simulate data refresh
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  const renderChart = (data: ChartData[], type: 'bar' | 'pie' = 'bar') => {
    const maxValue = Math.max(...data.map(d => d.value));
    
    if (type === 'pie') {
      const total = data.reduce((sum, d) => sum + d.value, 0);
      return (
        <div className="flex items-center justify-center h-48">
          <div className="relative w-32 h-32">
            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
              {data.map((item, index) => {
                const percentage = (item.value / total) * 100;
                const strokeDasharray = `${percentage} ${100 - percentage}`;
                const strokeDashoffset = data.slice(0, index).reduce((sum, d) => sum + (d.value / total) * 100, 0);
                
                return (
                  <circle
                    key={item.label}
                    cx="50"
                    cy="50"
                    r="15.915"
                    fill="transparent"
                    stroke={item.color}
                    strokeWidth="8"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={-strokeDashoffset}
                    className="transition-all duration-300"
                  />
                );
              })}
            </svg>
          </div>
          <div className="ml-6 space-y-2">
            {data.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className="text-sm font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    return (
      <div className="space-y-4">
        {data.map((item) => (
          <div key={item.label} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">{item.label}</span>
              <span className="font-medium">{item.value}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${(item.value / maxValue) * 100}%`,
                  backgroundColor: item.color || '#3B82F6'
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderTrendChart = (data: ChartData[]) => {
    const maxValue = Math.max(...data.map(d => d.value));
    
    return (
      <div className="h-48 flex items-end justify-between gap-1 px-4">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center gap-2 flex-1">
            <div
              className="w-full bg-primary-500 rounded-t transition-all duration-300 hover:bg-primary-600"
              style={{
                height: `${(item.value / Math.max(maxValue, 1)) * 120}px`,
                minHeight: item.value > 0 ? '4px' : '0px'
              }}
              title={`${item.label}: ${item.value}`}
            />
            <span className="text-xs text-gray-500 transform -rotate-45 origin-center">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
                <p className="text-gray-600">
                  Insights and metrics for {organization?.name}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={selectedTimeRange}
                  onChange={(e) => setSelectedTimeRange(e.target.value)}
                  className="input-field"
                >
                  {timeRanges.map(range => (
                    <option key={range.value} value={range.value}>
                      {range.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={refreshData}
                  disabled={isLoading}
                  className="btn-secondary flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  onClick={exportData}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Metric Categories */}
        <div className="flex items-center gap-4 mb-8">
          {metricCategories.map(category => (
            <button
              key={category.value}
              onClick={() => setSelectedMetric(category.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedMetric === category.value
                  ? 'bg-primary-100 text-primary-700 border border-primary-200'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>

        {/* Overview Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {overviewMetrics.map((metric) => (
            <div key={metric.label} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div className={metric.color}>
                  {metric.icon}
                </div>
                <div className={`flex items-center gap-1 text-sm ${
                  metric.changeType === 'increase' ? 'text-green-600' :
                  metric.changeType === 'decrease' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {metric.changeType === 'increase' ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : metric.changeType === 'decrease' ? (
                    <TrendingDown className="h-4 w-4" />
                  ) : null}
                  {metric.change.toFixed(1)}%
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-gray-900">{metric.value}</h3>
                <p className="text-gray-600">{metric.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* User Activity */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">User Activity</h3>
              <Activity className="h-5 w-5 text-gray-400" />
            </div>
            {renderChart(userActivityData)}
          </div>

          {/* Meeting Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Meeting Status</h3>
              <Calendar className="h-5 w-5 text-gray-400" />
            </div>
            {renderChart(meetingStatusData, 'pie')}
          </div>

          {/* Task Priority */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Task Priority Distribution</h3>
              <CheckSquare className="h-5 w-5 text-gray-400" />
            </div>
            {renderChart(taskPriorityData)}
          </div>

          {/* Department Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Department Distribution</h3>
              <Users className="h-5 w-5 text-gray-400" />
            </div>
            {renderChart(departmentData)}
          </div>
        </div>

        {/* Trend Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Meeting Trends */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Meeting Trends (30 days)</h3>
              <LineChart className="h-5 w-5 text-gray-400" />
            </div>
            {renderTrendChart(meetingTrendData)}
          </div>

          {/* Task Trends */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Task Creation Trends (30 days)</h3>
              <BarChart3 className="h-5 w-5 text-gray-400" />
            </div>
            {renderTrendChart(taskTrendData)}
          </div>
        </div>

        {/* Detailed Stats */}
        <div className="bg-white rounded-lg shadow p-6 mt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-6">Detailed Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-4">User Engagement</h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Daily Active Users</span>
                  <span className="text-sm font-medium">
                    {members.filter(m => m.last_seen && isToday(m.last_seen)).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Weekly Active Users</span>
                  <span className="text-sm font-medium">
                    {members.filter(m => m.last_seen && isThisWeek(m.last_seen)).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Monthly Active Users</span>
                  <span className="text-sm font-medium">
                    {members.filter(m => m.last_seen && isThisMonth(m.last_seen)).length}
                  </span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-4">Meeting Metrics</h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Avg. Meeting Duration</span>
                  <span className="text-sm font-medium">
                    {filteredMeetings.length > 0 
                      ? `${Math.round(filteredMeetings.reduce((sum, m) => sum + (m.duration || 60), 0) / filteredMeetings.length)} min`
                      : '0 min'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Meetings with Recordings</span>
                  <span className="text-sm font-medium">
                    {filteredMeetings.filter(m => m.recording_url).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Public Meetings</span>
                  <span className="text-sm font-medium">
                    {filteredMeetings.filter(m => m.is_public).length}
                  </span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-4">Task Metrics</h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Avg. Completion Time</span>
                  <span className="text-sm font-medium">2.3 days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Overdue Tasks</span>
                  <span className="text-sm font-medium">
                    {filteredTasks.filter(t => 
                      t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
                    ).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Tasks per User</span>
                  <span className="text-sm font-medium">
                    {members.length > 0 ? (filteredTasks.length / members.length).toFixed(1) : '0'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;