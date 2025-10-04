import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Calendar,
  User,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Plus,
  MoreVertical,
  Tag
} from 'lucide-react';
import { useTask } from '../../contexts/TaskContext';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import TaskComments from '../../components/tasks/TaskComments';
import TaskActivity from '../../components/tasks/TaskActivity';
import type { Task, TaskStatus, TaskPriority } from '../../types';
import { formatDate, formatTime, isToday, isTomorrow, isPast } from '../../utils/dateUtils';

const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { members } = useOrganization();
  const {
    currentTask,
    isLoading,
    error,
    getTask,
    updateTask,
    deleteTask,
    markTaskComplete
  } = useTask();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showPriorityMenu, setShowPriorityMenu] = useState(false);

  useEffect(() => {
    if (id) {
      getTask(id);
    }
  }, [id]);

  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!currentTask) return;
    
    setIsUpdating(true);
    try {
      if (newStatus === 'completed') {
        await markTaskComplete(currentTask.id);
      } else {
        await updateTask(currentTask.id, { status: newStatus });
      }
      await getTask(currentTask.id);
    } catch (err) {
      console.error('Failed to update task status:', err);
    } finally {
      setIsUpdating(false);
      setShowStatusMenu(false);
    }
  };

  const handlePriorityChange = async (newPriority: TaskPriority) => {
    if (!currentTask) return;
    
    setIsUpdating(true);
    try {
      await updateTask(currentTask.id, { priority: newPriority });
      await getTask(currentTask.id);
    } catch (err) {
      console.error('Failed to update task priority:', err);
    } finally {
      setIsUpdating(false);
      setShowPriorityMenu(false);
    }
  };

  const handleDelete = async () => {
    if (!currentTask) return;
    
    try {
      await deleteTask(currentTask.id);
      navigate('/tasks');
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-100 border-green-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100 border-green-200';
      case 'in_progress': return 'text-blue-600 bg-blue-100 border-blue-200';
      case 'pending': return 'text-gray-600 bg-gray-100 border-gray-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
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
    if (isToday(dueDate)) return `Due today at ${formatTime(dueDate)}`;
    if (isTomorrow(dueDate)) return `Due tomorrow at ${formatTime(dueDate)}`;
    return `Due ${formatDate(dueDate)} at ${formatTime(dueDate)}`;
  };

  const assignedMember = currentTask?.assigned_to 
    ? members.find(m => m.user_id === currentTask.assigned_to)
    : null;

  const createdByMember = currentTask?.created_by 
    ? members.find(m => m.user_id === currentTask.created_by)
    : null;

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

  if (error || !currentTask) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Task Not Found</h2>
          <p className="text-gray-600 mb-6">
            The task you're looking for doesn't exist or you don't have permission to view it.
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
              <button
                onClick={() => navigate(-1)}
                className="mr-4 p-2 text-gray-400 hover:text-gray-600"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{currentTask.title}</h1>
                <p className="text-gray-600">
                  Created {formatDate(currentTask.created_at)}
                </p>
              </div>
            </div>
            
            {canEdit && (
              <div className="flex items-center gap-2">
                <Link
                  to={`/tasks/${currentTask.id}/edit`}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Edit className="h-4 w-4" />
                  Edit
                </Link>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Task Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleStatusChange(
                      currentTask.status === 'completed' ? 'pending' : 'completed'
                    )}
                    disabled={isUpdating}
                    className={`p-2 rounded-full border-2 transition-colors ${
                      currentTask.status === 'completed'
                        ? 'bg-green-100 border-green-300 text-green-600'
                        : 'border-gray-300 text-gray-400 hover:border-green-300 hover:text-green-600'
                    }`}
                  >
                    <CheckCircle className="h-6 w-6" />
                  </button>
                  
                  <div>
                    <h2 className={`text-xl font-semibold ${
                      currentTask.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'
                    }`}>
                      {currentTask.title}
                    </h2>
                  </div>
                </div>
              </div>

              {currentTask.description && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
                  <div className="prose prose-sm max-w-none">
                    <p className="text-gray-600 whitespace-pre-wrap">{currentTask.description}</p>
                  </div>
                </div>
              )}

              {/* Tags */}
              {currentTask.tags && currentTask.tags.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {currentTask.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
                      >
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Comments Section */}
            <TaskComments taskId={currentTask.id} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status and Priority */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Details</h3>
              
              <div className="space-y-4">
                {/* Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <div className="relative">
                    <button
                      onClick={() => setShowStatusMenu(!showStatusMenu)}
                      disabled={!canEdit || isUpdating}
                      className={`w-full px-3 py-2 border rounded-md text-sm font-medium flex items-center justify-between ${
                        canEdit && !isUpdating ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed'
                      } ${getStatusColor(currentTask.status)}`}
                    >
                      <span className="capitalize">{currentTask.status.replace('_', ' ')}</span>
                      {canEdit && !isUpdating && <MoreVertical className="h-4 w-4" />}
                    </button>
                    
                    {showStatusMenu && canEdit && (
                      <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg">
                        {(['pending', 'in_progress', 'completed'] as TaskStatus[]).map((status) => (
                          <button
                            key={status}
                            onClick={() => handleStatusChange(status)}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm capitalize"
                          >
                            {status.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <div className="relative">
                    <button
                      onClick={() => setShowPriorityMenu(!showPriorityMenu)}
                      disabled={!canEdit || isUpdating}
                      className={`w-full px-3 py-2 border rounded-md text-sm font-medium flex items-center justify-between ${
                        canEdit && !isUpdating ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed'
                      } ${getPriorityColor(currentTask.priority)}`}
                    >
                      <span className="capitalize">{currentTask.priority}</span>
                      {canEdit && !isUpdating && <MoreVertical className="h-4 w-4" />}
                    </button>
                    
                    {showPriorityMenu && canEdit && (
                      <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg">
                        {(['low', 'medium', 'high'] as TaskPriority[]).map((priority) => (
                          <button
                            key={priority}
                            onClick={() => handlePriorityChange(priority)}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm capitalize"
                          >
                            {priority}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date
                  </label>
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                    <span className={getDueDateColor(currentTask.due_date)}>
                      {getDueDateLabel(currentTask.due_date)}
                    </span>
                  </div>
                </div>

                {/* Assigned To */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assigned To
                  </label>
                  <div className="flex items-center text-sm">
                    <User className="h-4 w-4 mr-2 text-gray-400" />
                    {assignedMember ? (
                      <span className="text-gray-900">
                        {assignedMember.profile?.full_name || assignedMember.profile?.email}
                      </span>
                    ) : (
                      <span className="text-gray-500">Unassigned</span>
                    )}
                  </div>
                </div>

                {/* Created By */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Created By
                  </label>
                  <div className="flex items-center text-sm">
                    <User className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-gray-900">
                      {createdByMember?.profile?.full_name || createdByMember?.profile?.email || 'Unknown'}
                    </span>
                  </div>
                </div>

                {/* Related Meeting */}
                {currentTask.meeting_id && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Related Meeting
                    </label>
                    <Link
                      to={`/meetings/${currentTask.meeting_id}`}
                      className="flex items-center text-sm text-primary-600 hover:text-primary-700"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      View Meeting
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Activity Timeline */}
            <TaskActivity taskId={currentTask.id} />
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600 mr-3" />
              <h3 className="text-lg font-medium text-gray-900">Delete Task</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this task? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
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

export default TaskDetailPage;