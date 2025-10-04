import React, { useState, useContext } from 'react';
import { X, Search, Users, MessageCircle, Check } from 'lucide-react';
import { ChatContext } from '../../contexts/ChatContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { useAuth } from '../../contexts/AuthContext';
import type { Profile } from '../../types';

interface CreateChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'direct' | 'group';
}

interface UserItemProps {
  user: Profile;
  isSelected: boolean;
  onToggle: (userId: string) => void;
}

function UserItem({ user, isSelected, onToggle }: UserItemProps) {
  return (
    <button
      onClick={() => onToggle(user.id)}
      className={`w-full p-3 text-left hover:bg-gray-50 transition-colors flex items-center space-x-3 ${
        isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : ''
      }`}
    >
      <div className="relative">
        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
          {user.full_name?.charAt(0).toUpperCase() || 'U'}
        </div>
        {isSelected && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
            <Check className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-gray-900 truncate">
          {user.full_name || 'Unknown User'}
        </div>
        <div className="text-xs text-gray-500 truncate">
          {user.email}
        </div>
        {user.department && (
          <div className="text-xs text-gray-400 truncate">
            {user.department.name}
          </div>
        )}
      </div>
    </button>
  );
}

export default function CreateChatModal({ isOpen, onClose, type }: CreateChatModalProps) {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('CreateChatModal must be used within a ChatProvider');
  }
  const { createRoom, createDirectMessage } = context;
  const { members } = useOrganization();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [roomName, setRoomName] = useState('');
  const [roomDescription, setRoomDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Filter out current user and search
  const availableUsers = (members || []).filter(member => {
    if (member.id === user?.id) return false;
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      member.full_name?.toLowerCase().includes(query) ||
      member.email?.toLowerCase().includes(query) ||
      member.department?.name?.toLowerCase().includes(query)
    );
  });

  const handleUserToggle = (userId: string) => {
    if (type === 'direct') {
      setSelectedUsers([userId]);
    } else {
      setSelectedUsers(prev => 
        prev.includes(userId)
          ? prev.filter(id => id !== userId)
          : [...prev, userId]
      );
    }
  };

  const handleCreate = async () => {
    if (selectedUsers.length === 0) return;
    
    setIsCreating(true);
    
    try {
      if (type === 'direct') {
        const room = await createDirectMessage(selectedUsers[0]);
        if (room) {
          onClose();
        }
      } else {
        if (!roomName.trim()) {
          alert('Please enter a room name');
          return;
        }
        
        const room = await createRoom({
          name: roomName.trim(),
          description: roomDescription.trim() || undefined,
          type: 'group',
          participant_ids: selectedUsers
        });
        
        if (room) {
          onClose();
        }
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedUsers([]);
    setRoomName('');
    setRoomDescription('');
    onClose();
  };

  const canCreate = selectedUsers.length > 0 && (type === 'direct' || roomName.trim());

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            {type === 'direct' ? (
              <MessageCircle className="w-6 h-6 text-blue-600" />
            ) : (
              <Users className="w-6 h-6 text-blue-600" />
            )}
            <h2 className="text-lg font-semibold text-gray-900">
              {type === 'direct' ? 'New Direct Message' : 'Create Group Chat'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Group Chat Settings */}
          {type === 'group' && (
            <div className="p-6 border-b border-gray-200">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Room Name *
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Enter room name..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    maxLength={50}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description (optional)
                  </label>
                  <textarea
                    value={roomDescription}
                    onChange={(e) => setRoomDescription(e.target.value)}
                    placeholder="What's this room about?"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    rows={2}
                    maxLength={200}
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* User Search */}
          <div className="p-6 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder={`Search ${type === 'direct' ? 'people' : 'team members'}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            {selectedUsers.length > 0 && (
              <div className="mt-3">
                <div className="text-sm text-gray-600 mb-2">
                  {type === 'direct' ? 'Selected:' : `Selected (${selectedUsers.length}):`}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedUsers.map(userId => {
                    const selectedUser = availableUsers.find(u => u.id === userId) || 
                                        members?.find(u => u.id === userId);
                    return selectedUser ? (
                      <span
                        key={userId}
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                      >
                        {selectedUser.full_name || 'Unknown User'}
                        <button
                          onClick={() => handleUserToggle(userId)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>
          
          {/* User List */}
          <div className="flex-1 overflow-y-auto">
            {availableUsers.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {searchQuery ? (
                  <div className="text-sm">No users found for "{searchQuery}"</div>
                ) : (
                  <div className="text-sm">No team members available</div>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {availableUsers.map((member) => (
                  <UserItem
                    key={member.id}
                    user={member}
                    isSelected={selectedUsers.includes(member.id)}
                    onToggle={handleUserToggle}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            {type === 'direct' 
              ? 'Select a person to start messaging'
              : `Select team members to add to the group (${selectedUsers.length} selected)`
            }
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={!canCreate || isCreating}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? 'Creating...' : (type === 'direct' ? 'Start Chat' : 'Create Group')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}