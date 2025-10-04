import React, { useState, useEffect } from 'react'
import { AtSign, Eye, EyeOff, MessageCircle, ExternalLink } from 'lucide-react'
import { TaskCollaborationService } from '../../services/taskCollaboration'
import { useAuth } from '../../contexts/AuthContext'
import type { TaskMentionWithUsers } from '../../types'
import { formatDistanceToNow } from 'date-fns'
import { Link } from 'react-router-dom'

interface TaskMentionsProps {
  className?: string
  showUnreadOnly?: boolean
  limit?: number
}

interface MentionItemProps {
  mention: TaskMentionWithUsers
  onMarkAsRead: (mentionId: string) => void
}

const MentionItem: React.FC<MentionItemProps> = ({ mention, onMarkAsRead }) => {
  const handleMarkAsRead = async () => {
    if (!mention.is_read) {
      const result = await TaskCollaborationService.markMentionAsRead(mention.id)
      if (result.message) {
        onMarkAsRead(mention.id)
      }
    }
  }

  const renderCommentPreview = (content: string) => {
    // Remove mention formatting for preview
    const cleanContent = content.replace(/@\[([^\]]+)\]\([^)]+\)/g, '@$1')
    return cleanContent.length > 100 ? `${cleanContent.substring(0, 100)}...` : cleanContent
  }

  return (
    <div 
      className={`p-4 border rounded-lg transition-colors ${
        mention.is_read ? 'bg-white border-gray-200' : 'bg-blue-50 border-blue-200'
      }`}
    >
      <div className="flex items-start space-x-3">
        {mention.mentioning_user?.avatar_url ? (
          <img
            src={mention.mentioning_user.avatar_url}
            alt={mention.mentioning_user.display_name}
            className="w-8 h-8 rounded-full"
          />
        ) : (
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-sm">
            {mention.mentioning_user?.display_name?.charAt(0).toUpperCase()}
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <span className="font-medium text-sm">
              {mention.mentioning_user?.display_name}
            </span>
            <span className="text-gray-500">mentioned you in a task</span>
            {!mention.is_read && (
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            )}
          </div>
          
          <div className="text-xs text-gray-500 mb-2">
            {formatDistanceToNow(new Date(mention.created_at), { addSuffix: true })}
          </div>
          
          {mention.comment && (
            <div className="bg-gray-50 rounded p-2 mb-2">
              <div className="flex items-center space-x-1 mb-1">
                <MessageCircle className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-500">Comment</span>
              </div>
              <p className="text-sm text-gray-700">
                {renderCommentPreview(mention.comment.content)}
              </p>
            </div>
          )}
          
          <div className="flex items-center space-x-3">
            <Link
              to={`/tasks/${mention.task_id}`}
              className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
              onClick={handleMarkAsRead}
            >
              <ExternalLink className="w-3 h-3" />
              <span>View Task</span>
            </Link>
            
            {!mention.is_read && (
              <button
                onClick={handleMarkAsRead}
                className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-800"
              >
                <Eye className="w-3 h-3" />
                <span>Mark as read</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export const TaskMentions: React.FC<TaskMentionsProps> = ({ 
  className = '',
  showUnreadOnly = false,
  limit = 20
}) => {
  const { user } = useAuth()
  const [mentions, setMentions] = useState<TaskMentionWithUsers[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  const loadMentions = async (pageNum = 1) => {
    if (!user) return

    try {
      const result = await TaskCollaborationService.getUserMentions(
        user.id,
        pageNum,
        limit,
        showUnreadOnly
      )
      
      if (pageNum === 1) {
        setMentions(result.data)
      } else {
        setMentions(prev => [...prev, ...result.data])
      }
      
      setHasMore(pageNum < result.totalPages)
      setPage(pageNum)
      
      // Count unread mentions
      const unread = result.data.filter(mention => !mention.is_read).length
      setUnreadCount(unread)
    } catch (error) {
      console.error('Error loading mentions:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      loadMentions()

      // Subscribe to real-time updates
      const subscription = TaskCollaborationService.subscribeToUserMentions(
        user.id,
        () => {
          loadMentions(1) // Reload mentions on any change
        }
      )

      return () => {
        subscription.unsubscribe()
      }
    }
  }, [user, showUnreadOnly])

  const handleMarkAsRead = (mentionId: string) => {
    setMentions(prev => 
      prev.map(mention => 
        mention.id === mentionId 
          ? { ...mention, is_read: true }
          : mention
      )
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return

    const result = await TaskCollaborationService.markAllMentionsAsRead(user.id)
    if (result.message) {
      setMentions(prev => 
        prev.map(mention => ({ ...mention, is_read: true }))
      )
      setUnreadCount(0)
    }
  }

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex items-center space-x-2">
          <AtSign className="w-5 h-5 text-gray-500" />
          <h3 className="font-medium">Mentions</h3>
        </div>
        <div className="text-center py-8 text-gray-500">Loading mentions...</div>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <AtSign className="w-5 h-5 text-gray-500" />
          <h3 className="font-medium">
            Mentions
            {unreadCount > 0 && (
              <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                {unreadCount} new
              </span>
            )}
          </h3>
        </div>
        
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-800"
          >
            <EyeOff className="w-4 h-4" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>
      
      {mentions.length > 0 ? (
        <div className="space-y-3">
          {mentions.map((mention) => (
            <MentionItem
              key={mention.id}
              mention={mention}
              onMarkAsRead={handleMarkAsRead}
            />
          ))}
          
          {hasMore && (
            <button
              onClick={() => loadMentions(page + 1)}
              className="w-full py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Load more mentions
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          {showUnreadOnly ? 'No unread mentions' : 'No mentions yet'}
        </div>
      )}
    </div>
  )
}

export default TaskMentions