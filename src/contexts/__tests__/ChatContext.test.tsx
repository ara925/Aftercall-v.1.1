import React, { useContext } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChatProvider, ChatContext } from '../ChatContext';
import { chatService } from '../../services/chat';
import { useAuth } from '../AuthContext';

// Mock dependencies
jest.mock('../../services/chat');
jest.mock('../AuthContext', () => ({
  useAuth: jest.fn()
}));
jest.mock('../OrganizationContext', () => ({
  useOrganization: jest.fn(() => ({
    organization: {
      id: 'org-1',
      name: 'Test Organization',
      slug: 'test-org'
    }
  }))
}));

const mockChatService = chatService as jest.Mocked<typeof chatService>;
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

// Test component that uses the chat context
const TestComponent: React.FC = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('TestComponent must be used within a ChatProvider');
  }
  const {
    rooms,
    currentRoom,
    messages,
    loading,
    error,
    loadRooms,
    selectRoom,
    sendMessage,
    createRoom
  } = context;

  return (
    <div>
      <div data-testid="loading">{loading ? 'Loading' : 'Not Loading'}</div>
      <div data-testid="error">{error || 'No Error'}</div>
      <div data-testid="rooms-count">{rooms.length}</div>
      <div data-testid="current-room">{currentRoom?.name || 'No Room'}</div>
      <div data-testid="messages-count">{messages.length}</div>
      
      <button onClick={() => loadRooms()} data-testid="load-rooms">
        Load Rooms
      </button>
      
      <button 
        onClick={() => selectRoom(rooms[0]?.id)} 
        data-testid="select-room"
        disabled={rooms.length === 0}
      >
        Select First Room
      </button>
      
      <button 
        onClick={() => sendMessage({ content: 'Hello, world!', message_type: 'text' })}
        data-testid="send-message"
        disabled={!currentRoom}
      >
        Send Message
      </button>
      
      <button 
        onClick={() => createRoom({ name: 'New Room', type: 'group' })}
        data-testid="create-room"
      >
        Create Room
      </button>
    </div>
  );
};

const renderWithProvider = (children: React.ReactNode) => {
  return render(
    <ChatProvider>
      {children}
    </ChatProvider>
  );
};

describe('ChatContext', () => {
  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    user_metadata: { full_name: 'Test User' }
  };

  const mockProfile = {
    id: 'user-1',
    organization_id: 'org-1',
    role: 'member'
  };

  const mockRooms = [
    {
      id: 'room-1',
      name: 'General',
      type: 'group' as const,
      organization_id: 'org-1',
      created_at: new Date().toISOString()
    },
    {
      id: 'room-2',
      name: 'Random',
      type: 'group' as const,
      organization_id: 'org-1',
      created_at: new Date().toISOString()
    }
  ];

  const mockMessages = [
    {
      id: 'msg-1',
      content: 'Hello',
      sender_id: 'user-1',
      room_id: 'room-1',
      message_type: 'text' as const,
      created_at: new Date().toISOString()
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      profile: mockProfile,
      loading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      updateProfile: jest.fn()
    });

    mockChatService.getChatRooms.mockResolvedValue({
      data: mockRooms,
      error: null
    });

    mockChatService.getMessages.mockResolvedValue({
      data: mockMessages,
      error: null
    });

    mockChatService.sendMessage.mockResolvedValue({
      data: {
        id: 'msg-2',
        content: 'Hello, world!',
        sender_id: 'user-1',
        room_id: 'room-1',
        message_type: 'text',
        created_at: new Date().toISOString()
      },
      error: null
    });

    mockChatService.createChatRoom.mockResolvedValue({
      data: {
        id: 'room-3',
        name: 'New Room',
        type: 'group',
        organization_id: 'org-1',
        created_at: new Date().toISOString()
      },
      error: null
    });

    // Mock subscription methods
    mockChatService.subscribeToRooms.mockReturnValue({
      unsubscribe: jest.fn()
    });
    mockChatService.subscribeToRoom.mockReturnValue({
      unsubscribe: jest.fn()
    });
    mockChatService.unsubscribe.mockReturnValue(undefined);
    mockChatService.markAsRead = jest.fn().mockResolvedValue({ error: null });
  });

  it('should provide initial state', async () => {
    renderWithProvider(<TestComponent />);

    // Wait for initial loading to complete (auto-triggered by organization.id)
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('Not Loading');
    });
    
    expect(screen.getByTestId('error')).toHaveTextContent('No Error');
    expect(screen.getByTestId('rooms-count')).toHaveTextContent('2'); // Should have loaded rooms
    expect(screen.getByTestId('current-room')).toHaveTextContent('No Room');
    expect(screen.getByTestId('messages-count')).toHaveTextContent('0');
  });

  it('should load rooms when loadRooms is called', async () => {
    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('load-rooms'));

    await waitFor(() => {
      expect(screen.getByTestId('rooms-count')).toHaveTextContent('2');
    });

    expect(mockChatService.getChatRooms).toHaveBeenCalledWith('org-1');
  });

  it('should handle errors when loading rooms', async () => {
    mockChatService.getChatRooms.mockResolvedValue({
      data: null,
      error: 'Failed to load rooms'
    });

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('load-rooms'));

    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Failed to load rooms');
    });
  });

  it('should select a room and load its messages', async () => {
    renderWithProvider(<TestComponent />);

    // First load rooms
    fireEvent.click(screen.getByTestId('load-rooms'));
    
    await waitFor(() => {
      expect(screen.getByTestId('rooms-count')).toHaveTextContent('2');
    });

    // Then select a room
    fireEvent.click(screen.getByTestId('select-room'));

    await waitFor(() => {
      expect(screen.getByTestId('current-room')).toHaveTextContent('General');
      expect(screen.getByTestId('messages-count')).toHaveTextContent('1');
    });

    expect(mockChatService.getMessages).toHaveBeenCalledWith('room-1');
  });

  it('should send a message', async () => {
    renderWithProvider(<TestComponent />);

    // Load rooms and select one
    fireEvent.click(screen.getByTestId('load-rooms'));
    await waitFor(() => {
      expect(screen.getByTestId('rooms-count')).toHaveTextContent('2');
    });

    fireEvent.click(screen.getByTestId('select-room'));
    await waitFor(() => {
      expect(screen.getByTestId('current-room')).toHaveTextContent('General');
    });

    // Send message
    fireEvent.click(screen.getByTestId('send-message'));

    await waitFor(() => {
      expect(mockChatService.sendMessage).toHaveBeenCalledWith({
        room_id: 'room-1',
        content: 'Hello, world!',
        message_type: 'text'
      });
    });
  });

  it('should create a new room', async () => {
    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('create-room'));

    await waitFor(() => {
      expect(mockChatService.createChatRoom).toHaveBeenCalledWith({
        name: 'New Room',
        type: 'group'
      });
    });
  });

  it('should handle loading state', async () => {
    // Make the service call take some time
    mockChatService.getChatRooms.mockImplementation(
      () => new Promise(resolve => 
        setTimeout(() => resolve({ data: mockRooms, error: null }), 100)
      )
    );

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('load-rooms'));

    // Should show loading initially
    expect(screen.getByTestId('loading')).toHaveTextContent('Loading');

    // Should stop loading after completion
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('Not Loading');
    });
  });

  it('should not work without authentication', () => {
    // Clear previous mock calls
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      loading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      updateProfile: jest.fn()
    });

    // Mock organization context to return null when no auth
    const mockUseOrganization = require('../OrganizationContext').useOrganization;
    mockUseOrganization.mockReturnValue({
      organization: null
    });

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('load-rooms'));

    // Should not call the service without authentication
    expect(mockChatService.getChatRooms).not.toHaveBeenCalled();
  });
});