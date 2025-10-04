import { supabase } from '../lib/supabase';
import type { ChatRoom, ChatMessage, ChatRoomParticipant } from '../types';

export interface CreateChatRoomData {
  name?: string;
  description?: string;
  type: 'direct' | 'group' | 'meeting' | 'department';
  meeting_id?: string;
  department_id?: string;
  is_private?: boolean;
  participant_ids?: string[];
}

export interface SendMessageData {
  room_id: string;
  content: string;
  message_type?: 'text' | 'file' | 'image' | 'system' | 'meeting_link';
  reply_to_id?: string;
  file_url?: string;
  file_name?: string;
  file_size?: number;
  metadata?: Record<string, any>;
}

export interface UpdateMessageData {
  content?: string;
  is_edited?: boolean;
  edited_at?: string;
}

class ChatService {
  // Chat Rooms
  async getChatRooms(organizationId: string) {
    try {
      const { data, error } = await supabase
        .from('chat_rooms')
        .select(`
          *,
          participants:chat_room_participants(
            id,
            user_id,
            role,
            joined_at,
            last_read_at,
            is_muted,
            user:profiles(
              id,
              email,
              first_name,
              last_name,
              display_name,
              avatar_url
            )
          ),
          latest_message:chat_messages(
            id,
            content,
            message_type,
            created_at,
            sender:profiles(
              id,
              display_name,
              avatar_url
            )
          )
        `)
        .eq('organization_id', organizationId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching chat rooms:', error);
      return { data: null, error: 'Failed to fetch chat rooms' };
    }
  }

  async getChatRoom(roomId: string) {
    try {
      const { data, error } = await supabase
        .from('chat_rooms')
        .select(`
          *,
          participants:chat_room_participants(
            id,
            user_id,
            role,
            joined_at,
            last_read_at,
            is_muted,
            user:profiles(
              id,
              email,
              first_name,
              last_name,
              display_name,
              avatar_url
            )
          ),
          meeting:meetings(
            id,
            title,
            scheduled_at,
            status
          )
        `)
        .eq('id', roomId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching chat room:', error);
      return { data: null, error: 'Failed to fetch chat room' };
    }
  }

  async createChatRoom(roomData: CreateChatRoomData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) throw new Error('User organization not found');

      // Create the chat room
      const { data: room, error: roomError } = await supabase
        .from('chat_rooms')
        .insert({
          organization_id: profile.organization_id,
          name: roomData.name,
          description: roomData.description,
          type: roomData.type,
          meeting_id: roomData.meeting_id,
          department_id: roomData.department_id,
          is_private: roomData.is_private || false,
          created_by: user.id
        })
        .select()
        .single();

      if (roomError) throw roomError;

      // Add participants
      if (roomData.participant_ids && roomData.participant_ids.length > 0) {
        const participants = roomData.participant_ids.map(userId => ({
          room_id: room.id,
          user_id: userId,
          role: userId === user.id ? 'admin' : 'member'
        }));

        const { error: participantsError } = await supabase
          .from('chat_room_participants')
          .insert(participants);

        if (participantsError) throw participantsError;
      } else {
        // Add creator as admin
        const { error: participantError } = await supabase
          .from('chat_room_participants')
          .insert({
            room_id: room.id,
            user_id: user.id,
            role: 'admin'
          });

        if (participantError) throw participantError;
      }

      return { data: room, error: null };
    } catch (error) {
      console.error('Error creating chat room:', error);
      return { data: null, error: 'Failed to create chat room' };
    }
  }

  async createDirectMessageRoom(otherUserId: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) throw new Error('User organization not found');

      // Use the database function to create or get existing DM room
      const { data, error } = await supabase
        .rpc('create_direct_message_room', {
          p_organization_id: profile.organization_id,
          p_user1_id: user.id,
          p_user2_id: otherUserId
        });

      if (error) throw error;

      return { data: { id: data }, error: null };
    } catch (error) {
      console.error('Error creating direct message room:', error);
      return { data: null, error: 'Failed to create direct message room' };
    }
  }

  async updateChatRoom(roomId: string, updates: Partial<CreateChatRoomData>) {
    try {
      const { data, error } = await supabase
        .from('chat_rooms')
        .update(updates)
        .eq('id', roomId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating chat room:', error);
      return { data: null, error: 'Failed to update chat room' };
    }
  }

  async deleteChatRoom(roomId: string) {
    try {
      const { error } = await supabase
        .from('chat_rooms')
        .delete()
        .eq('id', roomId);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting chat room:', error);
      return { error: 'Failed to delete chat room' };
    }
  }

  // Chat Messages
  async getMessages(roomId: string, limit = 50, offset = 0) {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select(`
          *,
          sender:profiles(
            id,
            email,
            first_name,
            last_name,
            display_name,
            avatar_url
          ),
          reply_to:chat_messages(
            id,
            content,
            sender:profiles(
              id,
              display_name
            )
          ),
          reactions:message_reactions(
            id,
            emoji,
            user:profiles(
              id,
              display_name
            )
          ),
          mentions:message_mentions(
            id,
            mentioned_user:profiles(
              id,
              display_name
            )
          )
        `)
        .eq('room_id', roomId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return { data: data?.reverse() || [], error: null };
    } catch (error) {
      console.error('Error fetching messages:', error);
      return { data: [], error: 'Failed to fetch messages' };
    }
  }

  async sendMessage(messageData: SendMessageData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          room_id: messageData.room_id,
          sender_id: user.id,
          content: messageData.content,
          message_type: messageData.message_type || 'text',
          reply_to_id: messageData.reply_to_id,
          file_url: messageData.file_url,
          file_name: messageData.file_name,
          file_size: messageData.file_size,
          metadata: messageData.metadata || {}
        })
        .select(`
          *,
          sender:profiles(
            id,
            email,
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .single();

      if (error) throw error;

      // Update room's updated_at timestamp
      await supabase
        .from('chat_rooms')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', messageData.room_id);

      return { data, error: null };
    } catch (error) {
      console.error('Error sending message:', error);
      return { data: null, error: 'Failed to send message' };
    }
  }

  async updateMessage(messageId: string, updates: UpdateMessageData) {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .update({
          ...updates,
          is_edited: true,
          edited_at: new Date().toISOString()
        })
        .eq('id', messageId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating message:', error);
      return { data: null, error: 'Failed to update message' };
    }
  }

  async deleteMessage(messageId: string) {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          content: 'This message was deleted'
        })
        .eq('id', messageId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error deleting message:', error);
      return { data: null, error: 'Failed to delete message' };
    }
  }

  // Participants
  async addParticipant(roomId: string, userId: string, role: 'admin' | 'moderator' | 'member' = 'member') {
    try {
      const { data, error } = await supabase
        .from('chat_room_participants')
        .insert({
          room_id: roomId,
          user_id: userId,
          role
        })
        .select(`
          *,
          user:profiles(
            id,
            email,
            first_name,
            last_name,
            display_name,
            avatar_url
          )
        `)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error adding participant:', error);
      return { data: null, error: 'Failed to add participant' };
    }
  }

  async removeParticipant(roomId: string, userId: string) {
    try {
      const { error } = await supabase
        .from('chat_room_participants')
        .delete()
        .eq('room_id', roomId)
        .eq('user_id', userId);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error removing participant:', error);
      return { error: 'Failed to remove participant' };
    }
  }

  async updateParticipant(roomId: string, userId: string, updates: Partial<ChatRoomParticipant>) {
    try {
      const { data, error } = await supabase
        .from('chat_room_participants')
        .update(updates)
        .eq('room_id', roomId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating participant:', error);
      return { data: null, error: 'Failed to update participant' };
    }
  }

  async markAsRead(roomId: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('chat_room_participants')
        .update({ last_read_at: new Date().toISOString() })
        .eq('room_id', roomId)
        .eq('user_id', user.id);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error marking as read:', error);
      return { error: 'Failed to mark as read' };
    }
  }

  // Reactions
  async addReaction(messageId: string, emoji: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('message_reactions')
        .insert({
          message_id: messageId,
          user_id: user.id,
          emoji
        })
        .select(`
          *,
          user:profiles(
            id,
            display_name
          )
        `)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error adding reaction:', error);
      return { data: null, error: 'Failed to add reaction' };
    }
  }

  async removeReaction(messageId: string, emoji: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('message_reactions')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', user.id)
        .eq('emoji', emoji);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error removing reaction:', error);
      return { error: 'Failed to remove reaction' };
    }
  }

  // Real-time subscriptions
  subscribeToRoom(roomId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`
        },
        callback
      )
      .subscribe();
  }

  subscribeToRooms(organizationId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`org:${organizationId}:rooms`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_rooms',
          filter: `organization_id=eq.${organizationId}`
        },
        callback
      )
      .subscribe();
  }

  unsubscribe(subscription: any) {
    return supabase.removeChannel(subscription);
  }
}

export const chatService = new ChatService();
export default chatService;