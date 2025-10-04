import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  CheckCircle,
  Clock,
  AlertTriangle,
  MoreVertical,
  Edit,
  Trash2,
  Archive
} from 'lucide-react';
import { useTask } from '../../contexts/TaskContext';
import { useAuth } from '../../contexts/AuthContext';
import type { Task, TaskStatus, TaskPriority } from '../../types';
import { formatDate, isToday, isTomorrow, isPast } from '../../utils/dateUtils';

type FilterType = 'all' | 'assigned_to_me' | 'created_by_me' | 'overdue' | 'due_today' | 'due_tomorrow';
type SortType = 'due_date' | 'created_at' | 'priority' | 'title';

const TaskListPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    tasks,
    isLoading,
    error,
    getTasks,
    updateTask,
    deleteTask,
    markTaskComplete,
    getTaskStats
  } = useTask();

  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>(
    (searchParams.get('status') as TaskStatus) || 'all'
  );
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>(
    (searchParams.get('priority') as TaskPriority) || 'all'
  );
  const [filterType, setFilterType] = useState<FilterType>(
    (searchParams.get('filter') as FilterType) || 'all'
  );
  const [sortBy, setSortBy] = useState<SortType>(
    (searchParams.get('sort') as SortType) || 'due_date'
  );
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadTasks();
    loadStats();
  }, [statusFilter, priorityFilter, filterType, sortBy]);

  useEffect(() => {
    // Update URL params
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (priorityFilter !== 'all') params.set('priority', priorityFilter);
    if (filterType !== 'all') params.set('filter', filterType);
    if (sortBy !== 'due_date') params.set('sort', sortBy);
    
    setSearchParams(params);
  }, [searchTerm, statusFilter, priorityFilter, filterType, sortBy, setSearchParams]);

  const loadTasks = async () => {
    try {
      const filters: any = {};
      
      if (statusFilter !== 'all') {
        filters.status = statusFilter;
      }
      
      if (priorityFilter !== 'all') {
        filters.priority = priorityFilter;
      }
      
      switch (filterType) {
        case 'assigned_to_me':
          filters.assigned_to = user?.id;
          break;
        case 'created_by_me':
          filters.created_by = user?.id;
          break;
        case 'overdue':
          filters.overdue = true;
          break;
        case 'due_today':
          filters.due_today = true;
          break;
        case 'due_tomorrow':
          filters.due_tomorrow = true;
          break;
      }
      
      await getTasks({
        ...filters,
        search: searchTerm || undefined,
        sort_by: sortBy,
        sort_order: 'asc'
      });
    } catch (err) {
      console.error('Failed to load tasks:', err);
    }
  };

  const loadStats = async () => {
    try {
      const taskStats = await getTaskStats();
      setStats(taskStats);
    } catch (err) {
      console.error('Failed to load task stats:', err);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadTasks();
  };

  const handleTaskToggle = async (taskId: string, completed: boolean) => {
    try {
      if (completed) {
        await markTaskComplete(taskId);
      } else {
        await updateTask(taskId, { status: 'pending' });
      }
      await loadTasks();
      await loadStats();
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const handleBulkAction = async (action: 'complete' | 'delete' | 'archive') => {
    try {
      for (const taskId of selectedTasks) {
        switch (action) {
          case 'complete':
            await markTaskComplete(taskId);
            break;
          case 'delete':
            await deleteTask(taskId);
            break;
          case 'archive':
            await updateTask(taskId, { status: 'completed' });
            break;
        }
      }
      setSelectedTasks([]);
      await loadTasks();
      await loadStats();
    } catch (err) {
      console.error('Failed to perform bulk action:', err);
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    );
  };

  const selectAllTasks = () => {
    setSelectedTasks(tasks.map(task => task.id));
  };

  const clearSelection = () => {
    setSelectedTasks([]);
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      case 'pending': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getDueDateColor = (dueDate: string | null) => {
    if (!dueDate) return 'text-gray-500';
    
    if (isPast(dueDate)) return 'text-red-600';
    if (isToday(dueDate)) return 'text-orange-600';
    if (isTomorrow(dueDate)) return 'text-yellow-600';
    return 'text-gray-600';
  };

  const getDueDateLabel = (dueDate: string | null) => {
    if (!dueDate) return 'No due date';
    
    if (isPast(dueDate)) return `Overdue (${formatDate(dueDate)})`;
    if (isToday(dueDate)) return 'Due today';
    if (isTomorrow(dueDate)) return 'Due tomorrow';
    return formatDate(dueDate);
  };

  if (isLoading && tasks.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tasks...</p>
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
              <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
              <p className="text-gray-600">
                Manage and track your tasks and assignments
              </p>
            </div>
            <Link to="/tasks/new" className="btn-primary flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Task
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Tasks</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Clock className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">In Progress</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.in_progress}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Completed</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.completed}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Overdue</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.overdue}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6">
            <form onSubmit={handleSearch} className="flex gap-4 mb-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search tasks..."
                    className="input pl-10"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
              </button>
            </form>

            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Filter Type
                  </label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as FilterType)}
                    className="input"
                  >
                    <option value="all">All Tasks</option>
                    <option value="assigned_to_me">Assigned to Me</option>
                    <option value="created_by_me">Created by Me</option>
                    <option value="overdue">Overdue</option>
                    <option value="due_today">Due Today</option>
                    <option value="due_tomorrow">Due Tomorrow</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
                    className="input"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
                    className="input"
                  >
                    <option value="all">All Priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortType)}
                    className="input"
                  >
                    <option value="due_date">Due Date</option>
                    <option value="created_at">Created Date</option>
                    <option value="priority">Priority</option>
                    <option value="title">Title</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedTasks.length > 0 && (
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">
                  {selectedTasks.length} task{selectedTasks.length !== 1 ? 's' : ''} selected
                </span>
                <button
                  onClick={clearSelection}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Clear selection
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleBulkAction('complete')}
                  className="btn-secondary text-sm"
                >
                  Mark Complete
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="btn-secondary text-sm text-red-600 hover:text-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tasks List */}
        <div className="bg-white rounded-lg shadow">
          {tasks.length > 0 ? (
            <>
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedTasks.length === tasks.length}
                    onChange={selectedTasks.length === tasks.length ? clearSelection : selectAllTasks}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              
              <div className="divide-y divide-gray-200">
                {tasks.map((task) => (
                  <div key={task.id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-start gap-4">
                      <input
                        type="checkbox"
                        checked={selectedTasks.includes(task.id)}
                        onChange={() => toggleTaskSelection(task.id)}
                        className="mt-1 h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      
                      <input
                        type="checkbox"
                        checked={task.status === 'completed'}
                        onChange={(e) => handleTaskToggle(task.id, e.target.checked)}
                        className="mt-1 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                      />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <Link
                              to={`/tasks/${task.id}`}
                              className={`text-sm font-medium hover:text-primary-600 ${
                                task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'
                              }`}
                            >
                              {task.title}
                            </Link>
                            
                            {task.description && (
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {task.description}
                              </p>
                            )}
                            
                            <div className="flex items-center gap-4 mt-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                                {task.status.replace('_', ' ')}
                              </span>
                              
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                                {task.priority}
                              </span>
                              
                              {task.due_date && (
                                <span className={`text-xs ${getDueDateColor(task.due_date)}`}>
                                  <Calendar className="h-3 w-3 inline mr-1" />
                                  {getDueDateLabel(task.due_date)}
                                </span>
                              )}
                              
                              {task.assigned_to && (
                                <span className="text-xs text-gray-500">
                                  <User className="h-3 w-3 inline mr-1" />
                                  Assigned
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            <Link
                              to={`/tasks/${task.id}/edit`}
                              className="p-1 text-gray-400 hover:text-gray-600"
                            >
                              <Edit className="h-4 w-4" />
                            </Link>
                            
                            <button
                              onClick={() => deleteTask(task.id).then(() => { loadTasks(); loadStats(); })}
                              className="p-1 text-gray-400 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-12 text-center">
              <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || filterType !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Get started by creating your first task'
                }
              </p>
              <Link to="/tasks/new" className="btn-primary">
                Create Task
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskListPage;