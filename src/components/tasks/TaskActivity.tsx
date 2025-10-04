import React, { useState, useEffect } from 'react'
import { Activity, Clock, User, MessageCircle, CheckCircle, AlertCircle, Edit, Trash2 } from 'lucide-react'
import { TaskCollaborationService } from '../../services/taskCollaboration'
import type { TaskActivityWithUser } from '../../types'
import { formatDistanceToNow, format } from 'date-fns'

interface TaskActivityProps {
  taskId: string
  className?: string
}

interface ActivityItemProps {
  activity: TaskActivityWithUser
}

const ActivityItem: React.FC<ActivityItemProps> = ({ activity }) => {
  const getActivityIcon = (actionType: string) => {
    switch (actionType) {
      case 'created':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'updated':
        return <Edit className="w-4 h-4 text-blue-500" />
      case 'commented':
        return <MessageCircle className="w-4 h-4 text-purple-500" />
      case 'assigned':
        return <User className="w-4 h-4 text-orange-500" />
      case 'status_changed':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />
      case 'priority_changed':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      case 'due_date_changed':
        return <Clock className="w-4 h-4 text-indigo-500" />
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-600" />
      case 'deleted':
        return <Trash2 className="w-4 h-4 text-red-600" />
      default:
        return <Activity className="w-4 h-4 text-gray-500" />
    }
  }

  const getActivityDescription = (actionType: string, actionData: any) => {
    switch (actionType) {
      case 'created':
        return 'created this task'
      case 'updated':
        return 'updated the task'
      case 'commented':
        return 'added a comment'
      case 'assigned':
        return actionData?.assignee_name 
          ? `assigned this task to ${actionData.assignee_name}`
          : 'assigned this task'
      case 'unassigned':
        return 'unassigned this task'
      case 'status_changed':
        return `changed status ${actionData?.from ? `from ${actionData.from} ` : ''}to ${actionData?.to || 'unknown'}`
      case 'priority_changed':
        return `changed priority ${actionData?.from ? `from ${actionData.from} ` : ''}to ${actionData?.to || 'unknown'}`
      case 'due_date_changed':
        if (actionData?.to) {
          return `set due date to ${format(new Date(actionData.to), 'MMM d, yyyy')}`
        } else if (actionData?.from) {
          return 'removed due date'
        }
        return 'changed due date'
      case 'completed':
        return 'marked this task as complete'
      case 'reopened':
        return 'reopened this task'
      case 'deleted':
        return 'deleted this task'
      default:
        return actionType.replace('_', ' ')
    }
  }

  const getActivityColor = (actionType: string) => {
    switch (actionType) {
      case 'created':
      case 'completed':
        return 'border-green-200 bg-green-50'
      case 'updated':
      case 'assigned':
        return 'border-blue-200 bg-blue-50'
      case 'commented':
        return 'border-purple-200 bg-purple-50'
      case 'status_changed':
      case 'priority_changed':
        return 'border-yellow-200 bg-yellow-50'
      case 'due_date_changed':
        return 'border-indigo-200 bg-indigo-50'
      case 'deleted':
        return 'border-red-200 bg-red-50'
      default:
        return 'border-gray-200 bg-gray-50'
    }
  }

  return (
    <div className={`flex space-x-3 p-3 rounded-lg border ${getActivityColor(activity.action_type)}`}>
      <div className="flex-shrink-0 mt-0.5">
        {getActivityIcon(activity.action_type)}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2">
          {activity.user?.avatar_url ? (
            <img
              src={activity.user.avatar_url}
              alt={activity.user.display_name}
              className="w-6 h-6 rounded-full"
            />
          ) : (
            <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs">
              {activity.user?.display_name?.charAt(0).toUpperCase()}
            </div>
          )}
          
          <div className="flex-1">
            <p className="text-sm text-gray-900">
              <span className="font-medium">{activity.user?.display_name}</span>
              {' '}
              <span>{getActivityDescription(activity.action_type, activity.action_data)}</span>
            </p>
            
            <div className="flex items-center space-x-2 mt-1">
              <time className="text-xs text-gray-500">
                {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
              </time>
              
              {activity.action_data?.comment_id && (
                <span className="text-xs text-gray-400">•</span>
              )}
            </div>
          </div>
        </div>
        
        {/* Show additional details for certain actions */}
        {activity.action_type === 'updated' && activity.action_data?.changes && (
          <div className="mt-2 text-xs text-gray-600">
            <div className="space-y-1">
              {Object.entries(activity.action_data.changes).map(([field, change]: [string, any]) => (
                <div key={field} className="flex items-center space-x-2">
                  <span className="font-medium capitalize">{field.replace('_', ' ')}:</span>
                  {change.from && (
                    <>
                      <span className="line-through text-gray-400">{change.from}</span>
                      <span>→</span>
                    </>
                  )}
                  <span className="font-medium">{change.to}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export const TaskActivity: React.FC<TaskActivityProps> = ({ taskId, className = '' }) => {
  const [activities, setActivities] = useState<TaskActivityWithUser[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [showAll, setShowAll] = useState(false)

  const loadActivities = async (pageNum = 1) => {
    try {
      const result = await TaskCollaborationService.getTaskActivity(taskId, pageNum)
      if (pageNum === 1) {
        setActivities(result.data)
      } else {
        setActivities(prev => [...prev, ...result.data])
      }
      setHasMore(pageNum < result.totalPages)
      setPage(pageNum)
    } catch (error) {
      console.error('Error loading activities:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadActivities()

    // Subscribe to real-time updates
    const subscription = TaskCollaborationService.subscribeToTaskActivity(
      taskId,
      () => {
        loadActivities(1) // Reload activities on any change
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [taskId])

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-gray-500" />
          <h3 className="font-medium">Activity</h3>
        </div>
        <div className="text-center py-8 text-gray-500">Loading activity...</div>
      </div>
    )
  }

  const displayedActivities = showAll ? activities : activities.slice(0, 5)

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-gray-500" />
          <h3 className="font-medium">Activity ({activities.length})</h3>
        </div>
        
        {activities.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {showAll ? 'Show less' : `Show all (${activities.length})`}
          </button>
        )}
      </div>
      
      {activities.length > 0 ? (
        <div className="space-y-3">
          {displayedActivities.map((activity) => (
            <ActivityItem key={activity.id} activity={activity} />
          ))}
          
          {showAll && hasMore && (
            <button
              onClick={() => loadActivities(page + 1)}
              className="w-full py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Load more activity
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          No activity yet.
        </div>
      )}
    </div>
  )
}

export default TaskActivity