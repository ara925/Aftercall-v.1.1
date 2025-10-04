import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { chatService, type CreateChatRoomData, type SendMessageData } from '../services/chat';
import { useAuth } from './AuthContext';
import { useOrganization } from './OrganizationContext';
import type { ChatRoom, ChatMessage, ChatRoomParticipant } from '../types';

interface ChatState {
  rooms: ChatRoom[];
  currentRoom: ChatRoom | null;
  messages: Record<string, ChatMessage[]>;
  loading: boolean;
  error: string | null;
  unreadCounts: Record<string, number>;
}

type ChatAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_ROOMS'; payload: ChatRoom[] }
  | { type: 'ADD_ROOM'; payload: ChatRoom }
  | { type: 'UPDATE_ROOM'; payload: ChatRoom }
  | { type: 'REMOVE_ROOM'; payload: string }
  | { type: 'SET_CURRENT_ROOM'; payload: ChatRoom | null }
  | { type: 'SET_MESSAGES'; payload: { roomId: string; messages: ChatMessage[] } }
  | { type: 'ADD_MESSAGE'; payload: { roomId: string; message: ChatMessage } }
  | { type: 'UPDATE_MESSAGE'; payload: { roomId: string; message: ChatMessage } }
  | { type: 'REMOVE_MESSAGE'; payload: { roomId: string; messageId: string } }
  | { type: 'SET_UNREAD_COUNT'; payload: { roomId: string; count: number } }
  | { type: 'CLEAR_UNREAD'; payload: string };

const initialState: ChatState = {
  rooms: [],
  currentRoom: null,
  messages: {},
  loading: false,
  error: null,
  unreadCounts: {}
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    
    case 'SET_ROOMS':
      return { ...state, rooms: action.payload, loading: false };
    
    case 'ADD_ROOM':
      return {
        ...state,
        rooms: [action.payload, ...state.rooms],
        loading: false
      };
    
    case 'UPDATE_ROOM':
      return {
        ...state,
        rooms: state.rooms.map(room =>
          room.id === action.payload.id ? action.payload : room
        ),
        currentRoom: state.currentRoom?.id === action.payload.id ? action.payload : state.currentRoom
      };
    
    case 'REMOVE_ROOM':
      return {
        ...state,
        rooms: state.rooms.filter(room => room.id !== action.payload),
        currentRoom: state.currentRoom?.id === action.payload ? null : state.currentRoom,
        messages: Object.fromEntries(
          Object.entries(state.messages).filter(([roomId]) => roomId !== action.payload)
        ),
        unreadCounts: Object.fromEntries(
          Object.entries(state.unreadCounts).filter(([roomId]) => roomId !== action.payload)
        )
      };
    
    case 'SET_CURRENT_ROOM':
      return { ...state, currentRoom: action.payload };
    
    case 'SET_MESSAGES':
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.payload.roomId]: action.payload.messages
        }
      };
    
    case 'ADD_MESSAGE':
      const existingMessages = state.messages[action.payload.roomId] || [];
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.payload.roomId]: [...existingMessages, action.payload.message]
        }
      };
    
    case 'UPDATE_MESSAGE':
      const roomMessages = state.messages[action.payload.roomId] || [];
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.payload.roomId]: roomMessages.map(msg =>
            msg.id === action.payload.message.id ? action.payload.message : msg
          )
        }
      };
    
    case 'REMOVE_MESSAGE':
      const filteredMessages = state.messages[action.payload.roomId] || [];
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.payload.roomId]: filteredMessages.filter(msg => msg.id !== action.payload.messageId)
        }
      };
    
    case 'SET_UNREAD_COUNT':
      return {
        ...state,
        unreadCounts: {
          ...state.unreadCounts,
          [action.payload.roomId]: action.payload.count
        }
      };
    
    case 'CLEAR_UNREAD':
      return {
        ...state,
        unreadCounts: {
          ...state.unreadCounts,
          [action.payload]: 0
        }
      };
    
    default:
      return state;
  }
}

interface ChatContextType {
  // State
  rooms: ChatRoom[];
  currentRoom: ChatRoom | null;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  unreadCounts: Record<string, number>;
  
  // Actions
  loadRooms: () => Promise<void>;
  createRoom: (roomData: CreateChatRoomData) => Promise<ChatRoom | null>;
  createDirectMessage: (userId: string) => Promise<ChatRoom | null>;
  selectRoom: (roomId: string) => Promise<void>;
  sendMessage: (messageData: Omit<SendMessageData, 'room_id'>) => Promise<ChatMessage | null>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  addReaction: (messageId: string, emoji: string) => Promise<void>;
  removeReaction: (messageId: string, emoji: string) => Promise<void>;
  markAsRead: (roomId?: string) => Promise<void>;
  addParticipant: (roomId: string, userId: string, role?: 'admin' | 'moderator' | 'member') => Promise<void>;
  removeParticipant: (roomId: string, userId: string) => Promise<void>;
  leaveRoom: (roomId: string) => Promise<void>;
  loadMoreMessages: (roomId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

// Export context for direct useContext usage
export { ChatContext };

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const { user } = useAuth();
  const { organization } = useOrganization();

  // Real-time subscriptions
  useEffect(() => {
    if (!organization?.id || !user?.id) return;

    // Subscribe to room changes
    const roomSubscription = chatService.subscribeToRooms(
      organization.id,
      (payload) => {
        const { eventType, new: newRecord, old: oldRecord } = payload;
        
        switch (eventType) {
          case 'INSERT':
            dispatch({ type: 'ADD_ROOM', payload: newRecord });
            break;
          case 'UPDATE':
            dispatch({ type: 'UPDATE_ROOM', payload: newRecord });
            break;
          case 'DELETE':
            dispatch({ type: 'REMOVE_ROOM', payload: oldRecord.id });
            break;
        }
      }
    );

    return () => {
      chatService.unsubscribe(roomSubscription);
    };
  }, [organization?.id, user?.id]);

  // Subscribe to current room messages
  useEffect(() => {
    if (!state.currentRoom?.id) return;

    const messageSubscription = chatService.subscribeToRoom(
      state.currentRoom.id,
      (payload) => {
        const { eventType, new: newRecord, old: oldRecord } = payload;
        
        switch (eventType) {
          case 'INSERT':
            dispatch({
              type: 'ADD_MESSAGE',
              payload: { roomId: state.currentRoom!.id, message: newRecord }
            });
            break;
          case 'UPDATE':
            dispatch({
              type: 'UPDATE_MESSAGE',
              payload: { roomId: state.currentRoom!.id, message: newRecord }
            });
            break;
          case 'DELETE':
            dispatch({
              type: 'REMOVE_MESSAGE',
              payload: { roomId: state.currentRoom!.id, messageId: oldRecord.id }
            });
            break;
        }
      }
    );

    return () => {
      chatService.unsubscribe(messageSubscription);
    };
  }, [state.currentRoom?.id]);

  // Load rooms on mount
  useEffect(() => {
    if (organization?.id) {
      loadRooms();
    }
  }, [organization?.id]);

  const loadRooms = useCallback(async () => {
    if (!organization?.id) return;

    dispatch({ type: 'SET_LOADING', payload: true });
    const { data, error } = await chatService.getChatRooms(organization.id);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    } else {
      dispatch({ type: 'SET_ROOMS', payload: data || [] });
    }
  }, [organization?.id]);

  const createRoom = useCallback(async (roomData: CreateChatRoomData): Promise<ChatRoom | null> => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const { data, error } = await chatService.createChatRoom(roomData);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
      return null;
    }
    
    if (data) {
      dispatch({ type: 'ADD_ROOM', payload: data });
      return data;
    }
    
    return null;
  }, []);

  const createDirectMessage = useCallback(async (userId: string): Promise<ChatRoom | null> => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const { data, error } = await chatService.createDirectMessageRoom(userId);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
      return null;
    }
    
    if (data?.id) {
      // Fetch the full room data
      const { data: roomData } = await chatService.getChatRoom(data.id);
      if (roomData) {
        dispatch({ type: 'ADD_ROOM', payload: roomData });
        return roomData;
      }
    }
    
    return null;
  }, []);

  const selectRoom = useCallback(async (roomId: string) => {
    const room = state.rooms.find(r => r.id === roomId);
    if (!room) return;

    dispatch({ type: 'SET_CURRENT_ROOM', payload: room });
    
    // Load messages if not already loaded
    if (!state.messages[roomId]) {
      const { data, error } = await chatService.getMessages(roomId);
      if (!error && data) {
        dispatch({ type: 'SET_MESSAGES', payload: { roomId, messages: data } });
      }
    }
    
    // Mark as read
    await markAsRead(roomId);
  }, [state.rooms, state.messages]);

  const sendMessage = useCallback(async (messageData: Omit<SendMessageData, 'room_id'>): Promise<ChatMessage | null> => {
    if (!state.currentRoom) return null;

    const { data, error } = await chatService.sendMessage({
      ...messageData,
      room_id: state.currentRoom.id
    });
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
      return null;
    }
    
    return data;
  }, [state.currentRoom]);

  const editMessage = useCallback(async (messageId: string, content: string) => {
    const { data, error } = await chatService.updateMessage(messageId, { content });
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const deleteMessage = useCallback(async (messageId: string) => {
    const { data, error } = await chatService.deleteMessage(messageId);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const addReaction = useCallback(async (messageId: string, emoji: string) => {
    const { data, error } = await chatService.addReaction(messageId, emoji);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const removeReaction = useCallback(async (messageId: string, emoji: string) => {
    const { error } = await chatService.removeReaction(messageId, emoji);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const markAsRead = useCallback(async (roomId?: string) => {
    const targetRoomId = roomId || state.currentRoom?.id;
    if (!targetRoomId) return;

    const { error } = await chatService.markAsRead(targetRoomId);
    
    if (!error) {
      dispatch({ type: 'CLEAR_UNREAD', payload: targetRoomId });
    }
  }, [state.currentRoom?.id]);

  const addParticipant = useCallback(async (roomId: string, userId: string, role: 'admin' | 'moderator' | 'member' = 'member') => {
    const { data, error } = await chatService.addParticipant(roomId, userId, role);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const removeParticipant = useCallback(async (roomId: string, userId: string) => {
    const { error } = await chatService.removeParticipant(roomId, userId);
    
    if (error) {
      dispatch({ type: 'SET_ERROR', payload: error });
    }
  }, []);

  const leaveRoom = useCallback(async (roomId: string) => {
    if (!user?.id) return;
    
    await removeParticipant(roomId, user.id);
    dispatch({ type: 'REMOVE_ROOM', payload: roomId });
  }, [user?.id, removeParticipant]);

  const loadMoreMessages = useCallback(async (roomId: string) => {
    const existingMessages = state.messages[roomId] || [];
    const { data, error } = await chatService.getMessages(roomId, 50, existingMessages.length);
    
    if (!error && data && data.length > 0) {
      dispatch({
        type: 'SET_MESSAGES',
        payload: { roomId, messages: [...data, ...existingMessages] }
      });
    }
  }, [state.messages]);

  const currentMessages = state.currentRoom ? state.messages[state.currentRoom.id] || [] : [];

  const value: ChatContextType = {
    // State
    rooms: state.rooms,
    currentRoom: state.currentRoom,
    messages: currentMessages,
    loading: state.loading,
    error: state.error,
    unreadCounts: state.unreadCounts,
    
    // Actions
    loadRooms,
    createRoom,
    createDirectMessage,
    selectRoom,
    sendMessage,
    editMessage,
    deleteMessage,
    addReaction,
    removeReaction,
    markAsRead,
    addParticipant,
    removeParticipant,
    leaveRoom,
    loadMoreMessages
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

// Hook removed for HMR compatibility - use useContext(ChatContext) directly or create local hooks

// Removed default export for HMR compatibility - use useChat() hook instead