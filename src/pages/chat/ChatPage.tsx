import React, { useState } from 'react';
import { ChatProvider } from '../../contexts/ChatContext';
import ChatSidebar from '../../components/chat/ChatSidebar';
import ChatRoom from '../../components/chat/ChatRoom';
import CreateChatModal from '../../components/chat/CreateChatModal';

interface CreateModalState {
  isOpen: boolean;
  type: 'direct' | 'group';
}

function ChatPageContent() {
  const [createModal, setCreateModal] = useState<CreateModalState>({
    isOpen: false,
    type: 'direct'
  });

  const handleCreateRoom = () => {
    setCreateModal({ isOpen: true, type: 'group' });
  };

  const handleCreateDirectMessage = () => {
    setCreateModal({ isOpen: true, type: 'direct' });
  };

  const handleCloseModal = () => {
    setCreateModal({ isOpen: false, type: 'direct' });
  };

  return (
    <div className="flex h-full bg-gray-50">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0">
        <ChatSidebar
          onCreateRoom={handleCreateRoom}
          onCreateDirectMessage={handleCreateDirectMessage}
        />
      </div>
      
      {/* Main Chat Area */}
      <div className="flex-1">
        <ChatRoom />
      </div>
      
      {/* Create Chat Modal */}
      <CreateChatModal
        isOpen={createModal.isOpen}
        type={createModal.type}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <ChatProvider>
      <ChatPageContent />
    </ChatProvider>
  );
}