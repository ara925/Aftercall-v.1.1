import React, { useState, useContext } from 'react';
import { Search, Plus, Hash, MessageCircle, Users, Settings, X } from 'lucide-react';
import { ChatContext } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import type { ChatRoom } from '../../types';

interface ChatSidebarProps {
  className?: string;
  onCreateRoom?: () => void;
  onCreateDirectMessage?: () => void;
}

interface RoomItemProps {
  room: ChatRoom;
  isActive: boolean;
  unreadCount: number;
  onClick: () => void;
}

function RoomItem({ room, isActive, unreadCount, onClick }: RoomItemProps) {
  const getRoomIcon = () => {
    switch (room.type) {
      case 'direct':
        return <MessageCircle className="w-4 h-4" />;
      case 'group':
        return <Users className="w-4 h-4" />;
      case 'meeting':
        return <Hash className="w-4 h-4" />;
      default:
        return <Hash className="w-4 h-4" />;
    }
  };

  const getLastMessagePreview = () => {
    if (!room.last_message) return 'No messages yet';
    
    const content = room.last_message.content;
    return content.length > 50 ? `${content.substring(0, 50)}...` : content;
  };

  return (
    <button
      onClick={onClick}
      className={`w-full p-3 text-left hover:bg-gray-50 transition-colors ${
        isActive ? 'bg-blue-50 border-r-2 border-blue-500' : ''
      }`}
    >
      <div className="flex items-center space-x-3">
        <div className={`flex-shrink-0 ${
          isActive ? 'text-blue-600' : 'text-gray-400'
        }`}>
          {getRoomIcon()}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className={`text-sm font-medium truncate ${
              isActive ? 'text-blue-900' : 'text-gray-900'
            }`}>
              {room.name}
            </h4>
            
            {unreadCount > 0 && (
              <span className="ml-2 bg-blue-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
          
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-gray-500 truncate">
              {getLastMessagePreview()}
            </p>
            
            {room.last_message && (
              <span className="text-xs text-gray-400 ml-2 flex-shrink-0">
                {formatDistanceToNow(new Date(room.last_message.created_at), { addSuffix: false })}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

export default function ChatSidebar({ 
  className = '', 
  onCreateRoom, 
  onCreateDirectMessage 
}: ChatSidebarProps) {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('ChatSidebar must be used within a ChatProvider');
  }
  const { rooms, currentRoom, selectRoom, unreadCounts, loading } = context;
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  // Filter rooms based on search query
  const filteredRooms = rooms.filter(room =>
    room.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group rooms by type
  const directMessages = filteredRooms.filter(room => room.type === 'direct');
  const groupChats = filteredRooms.filter(room => room.type === 'group');
  const meetingChats = filteredRooms.filter(room => room.type === 'meeting');

  const handleRoomSelect = (roomId: string) => {
    selectRoom(roomId);
  };

  const handleCreateRoom = () => {
    setShowCreateMenu(false);
    onCreateRoom?.();
  };

  const handleCreateDirectMessage = () => {
    setShowCreateMenu(false);
    onCreateDirectMessage?.();
  };

  return (
    <div className={`flex flex-col h-full bg-white border-r border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
          
          <div className="relative">
            <button
              onClick={() => setShowCreateMenu(!showCreateMenu)}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
            
            {showCreateMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
                <button
                  onClick={handleCreateDirectMessage}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>New Direct Message</span>
                </button>
                <button
                  onClick={handleCreateRoom}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Create Group Chat</span>
                </button>
              </div>
            )}
          </div>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Room List */}
      <div className="flex-1 overflow-y-auto">
        {loading && rooms.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <div className="text-sm">Loading conversations...</div>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            {searchQuery ? (
              <div className="text-sm">No conversations found for "{searchQuery}"</div>
            ) : (
              <div className="text-sm">
                <div className="mb-2">No conversations yet</div>
                <button
                  onClick={handleCreateDirectMessage}
                  className="text-blue-600 hover:text-blue-700 underline"
                >
                  Start your first conversation
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {/* Direct Messages */}
            {directMessages.length > 0 && (
              <div>
                <div className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Direct Messages
                </div>
                {directMessages.map((room) => (
                  <RoomItem
                    key={room.id}
                    room={room}
                    isActive={currentRoom?.id === room.id}
                    unreadCount={unreadCounts[room.id] || 0}
                    onClick={() => handleRoomSelect(room.id)}
                  />
                ))}
              </div>
            )}
            
            {/* Group Chats */}
            {groupChats.length > 0 && (
              <div>
                <div className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Group Chats
                </div>
                {groupChats.map((room) => (
                  <RoomItem
                    key={room.id}
                    room={room}
                    isActive={currentRoom?.id === room.id}
                    unreadCount={unreadCounts[room.id] || 0}
                    onClick={() => handleRoomSelect(room.id)}
                  />
                ))}
              </div>
            )}
            
            {/* Meeting Chats */}
            {meetingChats.length > 0 && (
              <div>
                <div className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Meeting Chats
                </div>
                {meetingChats.map((room) => (
                  <RoomItem
                    key={room.id}
                    room={room}
                    isActive={currentRoom?.id === room.id}
                    unreadCount={unreadCounts[room.id] || 0}
                    onClick={() => handleRoomSelect(room.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
            {user?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-900 truncate">
              {user?.full_name || 'Unknown User'}
            </div>
            <div className="text-xs text-gray-500">Online</div>
          </div>
          <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}