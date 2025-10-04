import React, { useState, useEffect, useRef } from 'react'
import { MessageCircle, Send, Reply, Edit2, Trash2, MoreVertical } from 'lucide-react'
import { TaskCollaborationService } from '../../services/taskCollaboration'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganization } from '../../contexts/OrganizationContext'
import type { TaskCommentWithUser, Profile } from '../../types'
import { formatDistanceToNow } from 'date-fns'

interface TaskCommentsProps {
  taskId: string
  className?: string
}

interface CommentFormProps {
  taskId: string
  replyTo?: string
  onSubmit: () => void
  onCancel?: () => void
  placeholder?: string
}

interface MentionSuggestion {
  id: string
  display_name: string
  avatar_url?: string
}

const CommentForm: React.FC<CommentFormProps> = ({
  taskId,
  replyTo,
  onSubmit,
  onCancel,
  placeholder = 'Add a comment...'
}) => {
  const { user } = useAuth()
  const { members } = useOrganization()
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showMentions, setShowMentions] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionSuggestions, setMentionSuggestions] = useState<MentionSuggestion[]>([])
  const [cursorPosition, setCursorPosition] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (mentionQuery) {
      const filtered = members.filter(member =>
        member.display_name.toLowerCase().includes(mentionQuery.toLowerCase())
      ).slice(0, 5)
      setMentionSuggestions(filtered)
      setShowMentions(true)
    } else {
      setShowMentions(false)
      setMentionSuggestions([])
    }
  }, [mentionQuery, members])

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    const position = e.target.selectionStart
    setContent(value)
    setCursorPosition(position)

    // Check for mention trigger
    const beforeCursor = value.substring(0, position)
    const mentionMatch = beforeCursor.match(/@([^\s]*)$/)
    
    if (mentionMatch) {
      setMentionQuery(mentionMatch[1])
    } else {
      setMentionQuery('')
    }
  }

  const insertMention = (user: MentionSuggestion) => {
    const beforeCursor = content.substring(0, cursorPosition)
    const afterCursor = content.substring(cursorPosition)
    const beforeMention = beforeCursor.replace(/@[^\s]*$/, '')
    const newContent = `${beforeMention}@${user.display_name} ${afterCursor}`
    
    setContent(newContent)
    setShowMentions(false)
    setMentionQuery('')
    
    // Focus back to textarea
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = beforeMention.length + user.display_name.length + 2
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(newPosition, newPosition)
      }
    }, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || !user) return

    setIsSubmitting(true)
    try {
      // Extract mentions from content
      const mentions = TaskCollaborationService.extractMentions(
        TaskCollaborationService.formatMentionContent(content, members)
      )

      const result = await TaskCollaborationService.createComment({
        task_id: taskId,
        user_id: user.id,
        content: TaskCollaborationService.formatMentionContent(content, members),
        reply_to: replyTo || null,
        mentions
      })

      if (result.data) {
        setContent('')
        onSubmit()
      }
    } catch (error) {
      console.error('Error creating comment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSubmit(e as any)
    }
    
    if (showMentions) {
      if (e.key === 'Escape') {
        setShowMentions(false)
        setMentionQuery('')
      }
    }
  }

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleContentChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
            disabled={isSubmitting}
          />
          
          {showMentions && mentionSuggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
              {mentionSuggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onClick={() => insertMention(suggestion)}
                  className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center space-x-2"
                >
                  {suggestion.avatar_url ? (
                    <img
                      src={suggestion.avatar_url}
                      alt={suggestion.display_name}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs">
                      {suggestion.display_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm">{suggestion.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="flex justify-between items-center">
          <div className="text-xs text-gray-500">
            Use @ to mention team members • Cmd/Ctrl + Enter to submit
          </div>
          <div className="flex space-x-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
                disabled={isSubmitting}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={!content.trim() || isSubmitting}
              className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3 h-3" />
              <span>{isSubmitting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

interface CommentItemProps {
  comment: TaskCommentWithUser
  taskId: string
  onUpdate: () => void
}

const CommentItem: React.FC<CommentItemProps> = ({ comment, taskId, onUpdate }) => {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)

  const isOwner = user?.id === comment.user_id
  const canEdit = isOwner
  const canDelete = isOwner

  const handleEdit = async () => {
    if (!editContent.trim()) return

    const result = await TaskCollaborationService.updateComment(comment.id, {
      content: editContent,
      is_edited: true
    })

    if (result.data) {
      setIsEditing(false)
      onUpdate()
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this comment?')) return

    const result = await TaskCollaborationService.deleteComment(comment.id)
    if (result.message) {
      onUpdate()
    }
  }

  const renderContent = (content: string) => {
    // Simple mention rendering - replace @[Name](id) with styled mentions
    return content.replace(
      /@\[([^\]]+)\]\([^)]+\)/g,
      '<span class="bg-blue-100 text-blue-800 px-1 rounded">@$1</span>'
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex space-x-3">
        {comment.user?.avatar_url ? (
          <img
            src={comment.user.avatar_url}
            alt={comment.user.display_name}
            className="w-8 h-8 rounded-full"
          />
        ) : (
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-sm">
            {comment.user?.display_name?.charAt(0).toUpperCase()}
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-sm">{comment.user?.display_name}</span>
                <span className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                </span>
                {comment.is_edited && (
                  <span className="text-xs text-gray-400">(edited)</span>
                )}
              </div>
              
              {(canEdit || canDelete) && (
                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-1 hover:bg-gray-200 rounded"
                  >
                    <MoreVertical className="w-4 h-4 text-gray-500" />
                  </button>
                  
                  {showMenu && (
                    <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                      {canEdit && (
                        <button
                          onClick={() => {
                            setIsEditing(true)
                            setShowMenu(false)
                          }}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center space-x-2"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => {
                            handleDelete()
                            setShowMenu(false)
                          }}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 text-red-600 flex items-center space-x-2"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded text-sm resize-none"
                  rows={2}
                />
                <div className="flex space-x-2">
                  <button
                    onClick={handleEdit}
                    className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false)
                      setEditContent(comment.content)
                    }}
                    className="px-2 py-1 text-gray-600 hover:text-gray-800 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="text-sm text-gray-700"
                dangerouslySetInnerHTML={{ __html: renderContent(comment.content) }}
              />
            )}
          </div>
          
          <div className="flex items-center space-x-4 mt-1 ml-3">
            <button
              onClick={() => setIsReplying(!isReplying)}
              className="text-xs text-gray-500 hover:text-gray-700 flex items-center space-x-1"
            >
              <Reply className="w-3 h-3" />
              <span>Reply</span>
            </button>
          </div>
          
          {isReplying && (
            <div className="mt-3 ml-3">
              <CommentForm
                taskId={taskId}
                replyTo={comment.id}
                onSubmit={() => {
                  setIsReplying(false)
                  onUpdate()
                }}
                onCancel={() => setIsReplying(false)}
                placeholder={`Reply to ${comment.user?.display_name}...`}
              />
            </div>
          )}
          
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-3 ml-6 space-y-3">
              {comment.replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  taskId={taskId}
                  onUpdate={onUpdate}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const TaskComments: React.FC<TaskCommentsProps> = ({ taskId, className = '' }) => {
  const [comments, setComments] = useState<TaskCommentWithUser[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)

  const loadComments = async (pageNum = 1) => {
    try {
      const result = await TaskCollaborationService.getTaskComments(taskId, pageNum)
      if (pageNum === 1) {
        setComments(result.data)
      } else {
        setComments(prev => [...prev, ...result.data])
      }
      setHasMore(pageNum < result.totalPages)
      setPage(pageNum)
    } catch (error) {
      console.error('Error loading comments:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadComments()

    // Subscribe to real-time updates
    const subscription = TaskCollaborationService.subscribeToTaskComments(
      taskId,
      () => {
        loadComments(1) // Reload comments on any change
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [taskId])

  const handleUpdate = () => {
    loadComments(1)
  }

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex items-center space-x-2">
          <MessageCircle className="w-5 h-5 text-gray-500" />
          <h3 className="font-medium">Comments</h3>
        </div>
        <div className="text-center py-8 text-gray-500">Loading comments...</div>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center space-x-2">
        <MessageCircle className="w-5 h-5 text-gray-500" />
        <h3 className="font-medium">Comments ({comments.length})</h3>
      </div>
      
      <CommentForm taskId={taskId} onSubmit={handleUpdate} />
      
      {comments.length > 0 ? (
        <div className="space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              taskId={taskId}
              onUpdate={handleUpdate}
            />
          ))}
          
          {hasMore && (
            <button
              onClick={() => loadComments(page + 1)}
              className="w-full py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Load more comments
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          No comments yet. Be the first to comment!
        </div>
      )}
    </div>
  )
}

export default TaskComments