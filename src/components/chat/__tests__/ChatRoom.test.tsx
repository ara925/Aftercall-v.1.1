import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChatRoom from '../ChatRoom';
import { ChatContext } from '../../../contexts/ChatContext';
import { useAuth } from '../../../contexts/AuthContext';

// Mock DOM methods
Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  value: jest.fn(),
  writable: true
});

// Mock dependencies
jest.mock('../../../contexts/ChatContext', () => ({
  ChatContext: {
    Provider: ({ children }: { children: React.ReactNode }) => children
  }
}));

// Mock useContext for ChatContext
const mockChatContext = {
  currentRoom: null,
  messages: [],
  sendMessage: jest.fn(),
  editMessage: jest.fn(),
  deleteMessage: jest.fn(),
  addReaction: jest.fn(),
  loading: false
};

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useContext: jest.fn()
}));
jest.mock('../../../contexts/AuthContext', () => ({
  useAuth: jest.fn()
}));

const mockUseContext = React.useContext as jest.MockedFunction<typeof React.useContext>;
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('ChatRoom', () => {
  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    full_name: 'Test User'
  };

  const mockRoom = {
    id: 'room-1',
    name: 'General',
    type: 'group' as const,
    organization_id: 'org-1',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    participants: []
  };

  const mockMessages = [
    {
      id: 'msg-1',
      content: 'Hello everyone!',
      sender_id: 'user-2',
      room_id: 'room-1',
      message_type: 'text' as const,
      created_at: '2024-01-01T10:00:00Z',
      updated_at: '2024-01-01T10:00:00Z',
      sender: {
        id: 'user-2',
        full_name: 'Jane Doe',
        email: 'jane@example.com'
      }
    },
    {
      id: 'msg-2',
      content: 'How is everyone doing?',
      sender_id: 'user-1',
      room_id: 'room-1',
      message_type: 'text' as const,
      created_at: '2024-01-01T10:05:00Z',
      updated_at: '2024-01-01T10:05:00Z',
      sender: {
        id: 'user-1',
        full_name: 'Test User',
        email: 'test@example.com'
      }
    }
  ];

  const mockSendMessage = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      loading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      updateProfile: jest.fn()
    });

    mockUseContext.mockImplementation((context) => {
      if (context === ChatContext) {
        return mockChatContext;
      }
      return undefined;
    });
    
    Object.assign(mockChatContext, {
      rooms: [mockRoom],
      currentRoom: mockRoom,
      messages: mockMessages,
      loading: false,
      error: null,
      unreadCounts: {},
      loadRooms: jest.fn(),
      createRoom: jest.fn(),
      createDirectMessage: jest.fn(),
      selectRoom: jest.fn(),
      sendMessage: mockSendMessage,
      editMessage: jest.fn(),
      deleteMessage: jest.fn(),
      addReaction: jest.fn(),
      removeReaction: jest.fn(),
      markAsRead: jest.fn(),
      addParticipant: jest.fn(),
      removeParticipant: jest.fn(),
      leaveRoom: jest.fn(),
      loadMoreMessages: jest.fn()
    });
  });

  it('should render chat room with messages', () => {
    render(<ChatRoom />);

    // Should show room name
    expect(screen.getByText('General')).toBeInTheDocument();

    // Should show messages
    expect(screen.getByText('Hello everyone!')).toBeInTheDocument();
    expect(screen.getByText('How is everyone doing?')).toBeInTheDocument();

    // Should show sender names
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('should render message input and send button', () => {
    render(<ChatRoom />);

    const messageInput = screen.getByPlaceholderText(/type a message/i);
    const buttons = screen.getAllByRole('button');
    const sendButton = buttons.find(button => button.disabled); // Send button is disabled initially

    expect(messageInput).toBeInTheDocument();
    expect(sendButton).toBeInTheDocument();
  });

  it('sends a message when send button is clicked', async () => {
    render(<ChatRoom />);
    
    const textarea = screen.getByRole('textbox');
    
    // Type a message
    fireEvent.change(textarea, { target: { value: 'Test message' } });
    
    // Find the send button (it should be the last button and enabled after typing)
    const buttons = screen.getAllByRole('button');
    const sendButton = buttons[buttons.length - 1]; // Send button is the last one
    
    // Click send button
    fireEvent.click(sendButton);
    
    await waitFor(() => {
      expect(mockSendMessage).toHaveBeenCalledWith({
        content: 'Test message',
        message_type: 'text'
      });
    });
    
    // Message input should be cleared
    expect(textarea).toHaveValue('');
  });

  it('should send message when Enter is pressed', async () => {
    render(<ChatRoom />);

    const messageInput = screen.getByPlaceholderText(/type a message/i);

    // Type a message
    fireEvent.change(messageInput, { target: { value: 'Test message' } });
    
    // Press Enter
    fireEvent.keyDown(messageInput, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      expect(mockSendMessage).toHaveBeenCalledWith({
        content: 'Test message',
        message_type: 'text'
      });
    });
  });

  it('should not send empty messages', () => {
    render(<ChatRoom />);

    const messageInput = screen.getByPlaceholderText(/type a message/i);
    const buttons = screen.getAllByRole('button');
    const sendButton = buttons.find(button => button.disabled); // Send button is disabled initially

    // Try to send empty message (button should be disabled)
    expect(sendButton).toBeDisabled();
    fireEvent.click(sendButton!);
    expect(mockSendMessage).not.toHaveBeenCalled();

    // Try to send whitespace only
    fireEvent.change(messageInput, { target: { value: '   ' } });
    fireEvent.click(sendButton!);
    expect(mockSendMessage).not.toHaveBeenCalled();
  });

  it('should show loading state', () => {
    Object.assign(mockChatContext, {
      rooms: [],
      currentRoom: mockRoom,
      messages: [],
      loading: true,
      error: null,
      unreadCounts: {},
      loadRooms: jest.fn(),
      createRoom: jest.fn(),
      createDirectMessage: jest.fn(),
      selectRoom: jest.fn(),
      sendMessage: jest.fn(),
      editMessage: jest.fn(),
      deleteMessage: jest.fn(),
      addReaction: jest.fn(),
      removeReaction: jest.fn(),
      markAsRead: jest.fn(),
      addParticipant: jest.fn(),
      removeParticipant: jest.fn(),
      leaveRoom: jest.fn(),
      loadMoreMessages: jest.fn()
    });

    render(<ChatRoom />);

    expect(screen.getByText('Loading messages...')).toBeInTheDocument();
  });

  it('should show no room selected state', () => {
    Object.assign(mockChatContext, {
      rooms: [mockRoom],
      currentRoom: null,
      messages: [],
      loading: false,
      error: null,
      unreadCounts: {},
      loadRooms: jest.fn(),
      createRoom: jest.fn(),
      createDirectMessage: jest.fn(),
      selectRoom: jest.fn(),
      sendMessage: jest.fn(),
      editMessage: jest.fn(),
      deleteMessage: jest.fn(),
      addReaction: jest.fn(),
      removeReaction: jest.fn(),
      markAsRead: jest.fn(),
      addParticipant: jest.fn(),
      removeParticipant: jest.fn(),
      leaveRoom: jest.fn(),
      loadMoreMessages: jest.fn()
    });

    render(<ChatRoom />);

    expect(screen.getByText('No chat selected')).toBeInTheDocument();
    expect(screen.getByText('Choose a conversation to start messaging')).toBeInTheDocument();
  });

  it('should show empty messages state', () => {
    Object.assign(mockChatContext, {
      rooms: [mockRoom],
      currentRoom: mockRoom,
      messages: [],
      loading: false,
      error: null,
      unreadCounts: {},
      loadRooms: jest.fn(),
      createRoom: jest.fn(),
      createDirectMessage: jest.fn(),
      selectRoom: jest.fn(),
      sendMessage: jest.fn(),
      editMessage: jest.fn(),
      deleteMessage: jest.fn(),
      addReaction: jest.fn(),
      removeReaction: jest.fn(),
      markAsRead: jest.fn(),
      addParticipant: jest.fn(),
      removeParticipant: jest.fn(),
      leaveRoom: jest.fn(),
      loadMoreMessages: jest.fn()
    });

    render(<ChatRoom />);

    expect(screen.getByText('No messages yet')).toBeInTheDocument();
    expect(screen.getByText('Start the conversation!')).toBeInTheDocument();
  });

  it('should disable send button when message is empty', () => {
    render(<ChatRoom />);

    const buttons = screen.getAllByRole('button');
    const sendButton = buttons.find(button => button.disabled); // Send button is disabled initially
    
    // Should be disabled initially
    expect(sendButton).toBeDisabled();

    // Should be enabled when message is typed
    const messageInput = screen.getByPlaceholderText(/type a message/i);
    fireEvent.change(messageInput, { target: { value: 'Test message' } });
    
    // After typing, find the now-enabled send button
    const updatedButtons = screen.getAllByRole('button');
    const enabledSendButton = updatedButtons.find(button => !button.disabled);
    expect(enabledSendButton).not.toBeDisabled();
  });
});