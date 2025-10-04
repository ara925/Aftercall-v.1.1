import { supabase } from '../lib/supabase';
import { Database } from '../types/supabase';

type Notification = Database['public']['Tables']['notifications']['Row'];
type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];
type NotificationSettings = Database['public']['Tables']['notification_settings']['Row'];
type NotificationSettingsUpdate = Database['public']['Tables']['notification_settings']['Update'];

export interface NotificationWithActions extends Notification {
  canMarkAsRead: boolean;
  canDelete: boolean;
}

export interface NotificationFilters {
  read?: boolean;
  category?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byCategory: Record<string, number>;
  byType: Record<string, number>;
}

class NotificationService {
  // Get notifications for current user
  async getNotifications(filters: NotificationFilters = {}): Promise<{
    notifications: NotificationWithActions[];
    total: number;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('notifications')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters.read !== undefined) {
        query = query.eq('read', filters.read);
      }
      if (filters.category) {
        query = query.eq('category', filters.category);
      }
      if (filters.type) {
        query = query.eq('type', filters.type);
      }
      if (filters.limit) {
        query = query.limit(filters.limit);
      }
      if (filters.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
      }

      const { data, error, count } = await query;
      if (error) throw error;

      const notificationsWithActions: NotificationWithActions[] = (data || []).map(notification => ({
        ...notification,
        canMarkAsRead: !notification.read,
        canDelete: true
      }));

      return {
        notifications: notificationsWithActions,
        total: count || 0
      };
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  // Get notification statistics
  async getNotificationStats(): Promise<NotificationStats> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('notifications')
        .select('read, category, type')
        .eq('user_id', user.id);

      if (error) throw error;

      const total = data?.length || 0;
      const unread = data?.filter(n => !n.read).length || 0;
      
      const byCategory: Record<string, number> = {};
      const byType: Record<string, number> = {};

      data?.forEach(notification => {
        byCategory[notification.category] = (byCategory[notification.category] || 0) + 1;
        byType[notification.type] = (byType[notification.type] || 0) + 1;
      });

      return {
        total,
        unread,
        byCategory,
        byType
      };
    } catch (error) {
      console.error('Error fetching notification stats:', error);
      throw error;
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Mark all notifications as read
  async markAllAsRead(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  // Delete notification
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  // Delete all read notifications
  async deleteAllRead(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id)
        .eq('read', true);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting read notifications:', error);
      throw error;
    }
  }

  // Create notification
  async createNotification(notification: Omit<NotificationInsert, 'id' | 'created_at' | 'updated_at'>): Promise<Notification> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert(notification)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  // Send notification using template
  async sendNotificationFromTemplate(
    templateName: string,
    userId: string,
    organizationId: string,
    variables: Record<string, string> = {}
  ): Promise<string> {
    try {
      const { data, error } = await supabase.rpc('send_notification_from_template', {
        p_template_name: templateName,
        p_user_id: userId,
        p_organization_id: organizationId,
        p_variables: variables
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error sending notification from template:', error);
      throw error;
    }
  }

  // Get notification settings
  async getNotificationSettings(): Promise<NotificationSettings | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching notification settings:', error);
      throw error;
    }
  }

  // Update notification settings
  async updateNotificationSettings(settings: NotificationSettingsUpdate): Promise<NotificationSettings> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('notification_settings')
        .update(settings)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating notification settings:', error);
      throw error;
    }
  }

  // Subscribe to real-time notifications
  subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
    return supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          callback(payload.new as Notification);
        }
      )
      .subscribe();
  }

  // Subscribe to notification updates (mark as read, delete)
  subscribeToNotificationUpdates(userId: string, callback: (notification: Notification) => void) {
    return supabase
      .channel('notification_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          callback(payload.new as Notification);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          callback(payload.old as Notification);
        }
      )
      .subscribe();
  }

  // Request browser notification permission
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      throw new Error('This browser does not support notifications');
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    return permission;
  }

  // Show browser notification
  showBrowserNotification(title: string, options?: NotificationOptions): Notification | null {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return null;
    }

    return new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options
    });
  }
}

export const notificationService = new NotificationService();
export default notificationService;