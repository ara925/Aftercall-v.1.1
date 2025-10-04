import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  Calendar,
  User,
  Shield,
  Settings,
  FileText,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle,
  Info,
  Clock,
  MapPin,
  Smartphone,
  Monitor,
  Globe,
  ChevronDown,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateTime, formatRelativeTime } from '../../utils/dateUtils';

interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  category: 'auth' | 'user' | 'organization' | 'meeting' | 'task' | 'system' | 'security';
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  location?: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  severity: 'low' | 'medium' | 'high' | 'critical';
  success: boolean;
  errorMessage?: string;
}

const AuditLogsPage: React.FC = () => {
  const { user } = useAuth();
  
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<string>('all');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [showFilters, setShowFilters] = useState(false);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [logsPerPage] = useState(5); // Reduced for testing pagination
  
  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'auth', label: 'Authentication' },
    { value: 'user', label: 'User Management' },
    { value: 'organization', label: 'Organization' },
    { value: 'meeting', label: 'Meetings' },
    { value: 'task', label: 'Tasks' },
    { value: 'system', label: 'System' },
    { value: 'security', label: 'Security' }
  ];
  
  const severityLevels = [
    { value: 'all', label: 'All Severities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'critical', label: 'Critical' }
  ];
  
  useEffect(() => {
    loadAuditLogs();
  }, [dateRange]);
  
  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, selectedCategory, selectedSeverity, selectedUser]);
  
  const loadAuditLogs = async () => {
    setIsLoading(true);
    try {
      // In a real app, this would fetch from your API
      // const response = await fetch(`/api/admin/audit-logs?start=${dateRange.start}&end=${dateRange.end}`);
      // const data = await response.json();
      
      // Mock data for demonstration
      const mockLogs: AuditLog[] = [
        {
          id: '1',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          userId: 'user1',
          userName: 'John Doe',
          userEmail: 'john@company.com',
          action: 'login_success',
          category: 'auth',
          resource: 'authentication',
          details: { method: '2fa', loginAttempt: 1 },
          ipAddress: '192.168.1.100',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          location: 'New York, NY',
          deviceType: 'desktop',
          severity: 'low',
          success: true
        },
        {
          id: '2',
          timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
          userId: 'user2',
          userName: 'Jane Smith',
          userEmail: 'jane@company.com',
          action: 'user_created',
          category: 'user',
          resource: 'user',
          resourceId: 'user123',
          details: { role: 'member', department: 'Engineering' },
          ipAddress: '192.168.1.101',
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          location: 'San Francisco, CA',
          deviceType: 'desktop',
          severity: 'medium',
          success: true
        },
        {
          id: '3',
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
          userId: 'user3',
          userName: 'Bob Wilson',
          userEmail: 'bob@company.com',
          action: 'login_failed',
          category: 'auth',
          resource: 'authentication',
          details: { reason: 'invalid_password', loginAttempt: 3 },
          ipAddress: '203.0.113.1',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X)',
          location: 'Unknown',
          deviceType: 'mobile',
          severity: 'high',
          success: false,
          errorMessage: 'Invalid password provided'
        },
        {
          id: '4',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
          userId: 'admin1',
          userName: 'Admin User',
          userEmail: 'admin@company.com',
          action: 'settings_updated',
          category: 'system',
          resource: 'system_settings',
          details: { section: 'security', changes: ['password_policy', 'session_timeout'] },
          ipAddress: '192.168.1.10',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          location: 'New York, NY',
          deviceType: 'desktop',
          severity: 'medium',
          success: true
        },
        {
          id: '5',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
          userId: 'user4',
          userName: 'Alice Johnson',
          userEmail: 'alice@company.com',
          action: 'meeting_created',
          category: 'meeting',
          resource: 'meeting',
          resourceId: 'meeting456',
          details: { title: 'Team Standup', participants: 5, duration: 30 },
          ipAddress: '192.168.1.102',
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          location: 'Austin, TX',
          deviceType: 'desktop',
          severity: 'low',
          success: true
        },
        {
          id: '6',
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
          userId: 'unknown',
          userName: 'Unknown User',
          userEmail: 'unknown@suspicious.com',
          action: 'unauthorized_access_attempt',
          category: 'security',
          resource: 'api',
          details: { endpoint: '/api/admin/users', method: 'GET' },
          ipAddress: '198.51.100.1',
          userAgent: 'curl/7.68.0',
          location: 'Unknown',
          deviceType: 'unknown',
          severity: 'critical',
          success: false,
          errorMessage: 'Unauthorized access attempt detected'
        },
        // Add more logs to trigger pagination (need >50 for multiple pages)
        ...Array.from({ length: 95 }, (_, i) => ({
          id: `${i + 7}`,
          timestamp: new Date(Date.now() - (25 + i) * 60 * 60 * 1000),
          userId: `user${(i % 5) + 1}`,
          userName: ['John Doe', 'Jane Smith', 'Bob Wilson', 'Alice Johnson', 'Admin User'][i % 5],
          userEmail: ['john@company.com', 'jane@company.com', 'bob@company.com', 'alice@company.com', 'admin@company.com'][i % 5],
          action: ['login_success', 'user_updated', 'meeting_joined', 'task_created', 'settings_viewed'][i % 5],
          category: ['auth', 'user', 'meeting', 'task', 'system'][i % 5] as 'auth' | 'user' | 'organization' | 'meeting' | 'task' | 'system' | 'security',
          resource: ['authentication', 'user', 'meeting', 'task', 'system_settings'][i % 5],
          resourceId: i % 3 === 0 ? `resource${i}` : undefined,
          details: { index: i, automated: true },
          ipAddress: `192.168.1.${100 + (i % 50)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          location: ['New York, NY', 'San Francisco, CA', 'Austin, TX', 'Seattle, WA', 'Boston, MA'][i % 5],
          deviceType: ['desktop', 'mobile', 'tablet'][i % 3] as 'desktop' | 'mobile' | 'tablet' | 'unknown',
          severity: ['low', 'medium', 'high'][i % 3] as 'low' | 'medium' | 'high' | 'critical',
          success: i % 10 !== 9,
          errorMessage: i % 10 === 9 ? 'Simulated error for testing' : undefined
        }))
      ];
      
      setLogs(mockLogs);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const filterLogs = () => {
    let filtered = logs;
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(log => 
        log.userName.toLowerCase().includes(term) ||
        log.userEmail.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        log.resource.toLowerCase().includes(term) ||
        log.ipAddress.includes(term)
      );
    }
    
    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(log => log.category === selectedCategory);
    }
    
    // Severity filter
    if (selectedSeverity !== 'all') {
      filtered = filtered.filter(log => log.severity === selectedSeverity);
    }
    
    // User filter
    if (selectedUser !== 'all') {
      filtered = filtered.filter(log => log.userId === selectedUser);
    }
    
    setFilteredLogs(filtered);
    setCurrentPage(1);
  };
  
  const exportLogs = () => {
    const exportData = {
      logs: filteredLogs,
      filters: {
        searchTerm,
        category: selectedCategory,
        severity: selectedSeverity,
        user: selectedUser,
        dateRange
      },
      exportedAt: new Date().toISOString(),
      totalLogs: filteredLogs.length
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-700 bg-red-100 border-red-200';
      case 'high': return 'text-orange-700 bg-orange-100 border-orange-200';
      case 'medium': return 'text-yellow-700 bg-yellow-100 border-yellow-200';
      case 'low': return 'text-green-700 bg-green-100 border-green-200';
      default: return 'text-gray-700 bg-gray-100 border-gray-200';
    }
  };
  
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'auth': return <Shield className="h-4 w-4" />;
      case 'user': return <User className="h-4 w-4" />;
      case 'organization': return <Settings className="h-4 w-4" />;
      case 'meeting': return <Calendar className="h-4 w-4" />;
      case 'task': return <FileText className="h-4 w-4" />;
      case 'system': return <Settings className="h-4 w-4" />;
      case 'security': return <AlertTriangle className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };
  
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile': return <Smartphone className="h-4 w-4" />;
      case 'tablet': return <Smartphone className="h-4 w-4" />;
      case 'desktop': return <Monitor className="h-4 w-4" />;
      default: return <Globe className="h-4 w-4" />;
    }
  };
  
  const uniqueUsers = Array.from(new Set(logs.map(log => log.userId)))
    .map(userId => {
      const log = logs.find(l => l.userId === userId);
      return { value: userId, label: log ? `${log.userName} (${log.userEmail})` : userId };
    });
  
  // Pagination
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);
  
  // Debug logging for tests
  if (process.env.NODE_ENV === 'test') {
    console.error('DEBUG PAGINATION:', {
      filteredLogsLength: filteredLogs.length,
      logsPerPage,
      totalPages,
      shouldShowPagination: totalPages > 1
    });
  }
  const startIndex = (currentPage - 1) * logsPerPage;
  const endIndex = startIndex + logsPerPage;
  const currentLogs = filteredLogs.slice(startIndex, endIndex);
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
                <p className="text-gray-600">
                  Monitor system activities and security events
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Filter className="h-4 w-4" />
                  Filters
                  {showFilters ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={exportLogs}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <button
                  onClick={loadAuditLogs}
                  disabled={isLoading}
                  className="btn-primary flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-lg shadow mb-6 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search logs..."
                    className="input-field pl-10"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="input-field"
                >
                  {categories.map(category => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Severity
                </label>
                <select
                  value={selectedSeverity}
                  onChange={(e) => setSelectedSeverity(e.target.value)}
                  className="input-field"
                >
                  {severityLevels.map(level => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  User
                </label>
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="input-field"
                >
                  <option value="all">All Users</option>
                  {uniqueUsers.map(user => (
                    <option key={user.value} value={user.value}>
                      {user.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Date Range</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="from-date" className="block text-sm font-medium text-gray-700 mb-2">
                    From
                  </label>
                  <input
                    id="from-date"
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                    className="input-field"
                  />
                </div>
                
                <div>
                  <label htmlFor="to-date" className="block text-sm font-medium text-gray-700 mb-2">
                    To
                  </label>
                  <input
                    id="to-date"
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FileText className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Logs</p>
                <p className="text-2xl font-semibold text-gray-900">{filteredLogs.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Successful</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {filteredLogs.filter(log => log.success).length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Failed</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {filteredLogs.filter(log => !log.success).length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Shield className="h-8 w-8 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Critical</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {filteredLogs.filter(log => log.severity === 'critical').length}
                </p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Logs Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading audit logs...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No audit logs found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table role="table" className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Timestamp
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        IP Address
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Severity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentLogs.map((log) => (
                      <React.Fragment key={log.id}>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <div>
                              <div className="font-medium">{formatDateTime(log.timestamp)}</div>
                              <div className="text-gray-500">{formatRelativeTime(log.timestamp)}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-8 w-8">
                                <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                                  <User className="h-4 w-4 text-gray-600" />
                                </div>
                              </div>
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">{log.userName}</div>
                                <div className="text-sm text-gray-500">{log.userEmail}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <div className="font-medium">{log.action.replace(/_/g, ' ')}</div>
                            <div className="text-gray-500">{log.resource}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              {getCategoryIcon(log.category)}
                              <span className="ml-2 text-sm text-gray-900 capitalize">{log.category}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              {getDeviceIcon(log.deviceType)}
                              <div className="ml-2">
                                <div className="text-sm text-gray-900">{log.ipAddress}</div>
                                <div className="text-sm text-gray-500">{log.location || 'Unknown'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {log.success ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Success
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Failed
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSeverityColor(log.severity)}`}>
                              {log.severity.charAt(0).toUpperCase() + log.severity.slice(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                              className="text-primary-600 hover:text-primary-900 flex items-center gap-1"
                            >
                              <Eye className="h-4 w-4" />
                              Details
                            </button>
                          </td>
                        </tr>
                        
                        {expandedLog === log.id && (
                          <tr>
                            <td colSpan={8} className="px-6 py-4 bg-gray-50">
                              <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <h4 className="text-sm font-medium text-gray-900 mb-2">Request Details</h4>
                                    <div className="bg-white rounded p-3 text-sm">
                                      <div className="grid grid-cols-2 gap-2">
                                        <span className="text-gray-500">User Agent:</span>
                                        <span className="text-gray-900 break-all">{log.userAgent}</span>
                                        <span className="text-gray-500">Device Type:</span>
                                        <span className="text-gray-900 capitalize">{log.deviceType}</span>
                                        {log.resourceId && (
                                          <>
                                            <span className="text-gray-500">Resource ID:</span>
                                            <span className="text-gray-900">{log.resourceId}</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div>
                                    <h4 className="text-sm font-medium text-gray-900 mb-2">Additional Details</h4>
                                    <div className="bg-white rounded p-3 text-sm">
                                      <pre className="whitespace-pre-wrap text-gray-900">
                                        {JSON.stringify(log.details, null, 2)}
                                      </pre>
                                    </div>
                                  </div>
                                </div>
                                
                                {log.errorMessage && (
                                  <div>
                                    <h4 className="text-sm font-medium text-red-900 mb-2">Error Message</h4>
                                    <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
                                      {log.errorMessage}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div data-testid="pagination-section" className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                  <div>
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Page <span className="font-medium">{currentPage}</span> of{' '}
                        <span className="font-medium">{totalPages}</span>
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Previous
                        </button>
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const page = i + 1;
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === page
                                  ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                        <button
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Next
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuditLogsPage;