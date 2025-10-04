import { chatService } from '../chat';
import { supabase } from '../../lib/supabase';
import type { CreateChatRoomData, SendMessageData } from '../chat';

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn(() => Promise.resolve({ data: [], error: null }))
        }))
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => Promise.resolve({ data: [{ id: 'test-id' }], error: null }))
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ data: [], error: null }))
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ data: [], error: null }))
      }))
    }))
  }
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('ChatService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getChatRooms', () => {
    it('should fetch chat rooms for an organization', async () => {
      const mockRooms = [
        {
          id: 'room-1',
          name: 'General',
          type: 'group',
          organization_id: 'org-1',
          created_at: new Date().toISOString()
        }
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: mockRooms, error: null })
          })
        })
      } as any);

      const result = await chatService.getChatRooms('org-1');

      expect(result.data).toEqual(mockRooms);
      expect(result.error).toBeNull();
      expect(mockSupabase.from).toHaveBeenCalledWith('chat_rooms');
    });

    it('should handle errors when fetching chat rooms', async () => {
      const mockError = new Error('Database error');

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockRejectedValue(mockError)
          })
        })
      } as any);

      const result = await chatService.getChatRooms('org-1');

      expect(result.data).toBeNull();
      expect(result.error).toBe('Failed to fetch chat rooms');
    });
  });

  describe('createChatRoom', () => {
    it('should create a new chat room', async () => {
      const roomData: CreateChatRoomData = {
        name: 'Test Room',
        type: 'group',
        is_private: false,
        participant_ids: ['user-1', 'user-2']
      };

      const mockRoom = {
        id: 'room-1',
        ...roomData,
        organization_id: 'org-1',
        created_at: new Date().toISOString()
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockResolvedValue({ data: [mockRoom], error: null })
        })
      } as any);

      const result = await chatService.createChatRoom('org-1', 'user-1', roomData);

      expect(result.data).toEqual(mockRoom);
      expect(result.error).toBeNull();
    });

    it('should handle errors when creating chat room', async () => {
      const roomData: CreateChatRoomData = {
        name: 'Test Room',
        type: 'group'
      };

      const mockError = new Error('Insert failed');

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockRejectedValue(mockError)
        })
      } as any);

      const result = await chatService.createChatRoom('org-1', 'user-1', roomData);

      expect(result.data).toBeNull();
      expect(result.error).toBe('Failed to create chat room');
    });
  });

  describe('sendMessage', () => {
    it('should send a message to a chat room', async () => {
      const messageData: SendMessageData = {
        room_id: 'room-1',
        content: 'Hello, world!',
        message_type: 'text'
      };

      const mockMessage = {
        id: 'msg-1',
        ...messageData,
        sender_id: 'user-1',
        created_at: new Date().toISOString()
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockResolvedValue({ data: [mockMessage], error: null })
        })
      } as any);

      const result = await chatService.sendMessage('user-1', messageData);

      expect(result.data).toEqual(mockMessage);
      expect(result.error).toBeNull();
    });

    it('should handle errors when sending message', async () => {
      const messageData: SendMessageData = {
        room_id: 'room-1',
        content: 'Hello, world!'
      };

      const mockError = new Error('Send failed');

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockRejectedValue(mockError)
        })
      } as any);

      const result = await chatService.sendMessage('user-1', messageData);

      expect(result.data).toBeNull();
      expect(result.error).toBe('Failed to send message');
    });
  });

  describe('getMessages', () => {
    it('should fetch messages for a chat room', async () => {
      const mockMessages = [
        {
          id: 'msg-1',
          content: 'Hello',
          sender_id: 'user-1',
          room_id: 'room-1',
          created_at: new Date().toISOString()
        }
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue({ data: mockMessages, error: null })
            })
          })
        })
      } as any);

      const result = await chatService.getMessages('room-1');

      expect(result.data).toEqual(mockMessages);
      expect(result.error).toBeNull();
    });
  });

  describe('addParticipant', () => {
    it('should add a participant to a chat room', async () => {
      const mockParticipant = {
        id: 'participant-1',
        room_id: 'room-1',
        user_id: 'user-2',
        role: 'member'
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockResolvedValue({ data: [mockParticipant], error: null })
        })
      } as any);

      const result = await chatService.addParticipant('room-1', 'user-2', 'member');

      expect(result.data).toEqual(mockParticipant);
      expect(result.error).toBeNull();
    });
  });

  describe('removeParticipant', () => {
    it('should remove a participant from a chat room', async () => {
      mockSupabase.from.mockReturnValue({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ data: [], error: null })
          })
        })
      } as any);

      const result = await chatService.removeParticipant('room-1', 'user-2');

      expect(result.error).toBeNull();
    });
  });
});