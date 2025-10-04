import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useOrganization } from './OrganizationContext';
import { notificationService, NotificationWithActions } from '../services/notificationService';
import { Database } from '../types/supabase';

type NotificationSettings = Database['public']['Tables']['notification_settings']['Row'];

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category: 'general' | 'meeting' | 'task' | 'chat' | 'system' | 'announcement';
  read: boolean;
  createdAt: Date;
  actionUrl?: string;
  actionText?: string;
  metadata?: Record<string, any>;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  settings: NotificationSettings | null;
  addNotification: (notification: Omit<Notification, 'id' | 'read' | 'createdAt'>) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllRead: () => Promise<void>;
  updateSettings: (settings: Partial<NotificationSettings>) => Promise<void>;
  requestPermission: () => Promise<NotificationPermission>;
  refreshNotifications: () => Promise<void>;
  sendNotificationFromTemplate: (templateName: string, userId: string, variables?: Record<string, string>) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Export context for direct useContext usage
export { NotificationContext };

// Hook removed for HMR compatibility - use useContext(NotificationContext) directly or create local hooks

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const { currentOrganization } = useOrganization();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);

  // Convert database notification to context notification
  const convertNotification = (dbNotification: NotificationWithActions): Notification => ({
    id: dbNotification.id,
    title: dbNotification.title,
    message: dbNotification.message,
    type: dbNotification.type as 'info' | 'success' | 'warning' | 'error',
    category: dbNotification.category as 'general' | 'meeting' | 'task' | 'chat' | 'system' | 'announcement',
    read: dbNotification.read,
    createdAt: new Date(dbNotification.created_at),
    actionUrl: dbNotification.action_url || undefined,
    actionText: dbNotification.action_text || undefined,
    metadata: dbNotification.metadata || undefined,
  });

  // Load notifications and settings
  const loadData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const [notificationsResult, settingsResult] = await Promise.all([
        notificationService.getNotifications({ limit: 50 }),
        notificationService.getNotificationSettings()
      ]);

      setNotifications(notificationsResult.notifications.map(convertNotification));
      setSettings(settingsResult);
    } catch (error) {
      console.error('Error loading notification data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadData();
  }, [user]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    const newNotificationChannel = notificationService.subscribeToNotifications(
      user.id,
      (dbNotification) => {
        const notification = convertNotification(dbNotification as NotificationWithActions);
        setNotifications(prev => [notification, ...prev]);

        // Show browser notification if permission granted and settings allow
        if (settings?.push_notifications && Notification.permission === 'granted') {
          notificationService.showBrowserNotification(notification.title, {
            body: notification.message,
            tag: notification.id,
          });
        }
      }
    );

    const updateChannel = notificationService.subscribeToNotificationUpdates(
      user.id,
      (dbNotification) => {
        const notification = convertNotification(dbNotification as NotificationWithActions);
        setNotifications(prev => {
          const index = prev.findIndex(n => n.id === notification.id);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = notification;
            return updated;
          }
          return prev;
        });
      }
    );

    return () => {
      newNotificationChannel.unsubscribe();
      updateChannel.unsubscribe();
    };
  }, [user, settings?.push_notifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const addNotification = async (notification: Omit<Notification, 'id' | 'read' | 'createdAt'>) => {
    if (!user || !currentOrganization) return;

    try {
      await notificationService.createNotification({
        organization_id: currentOrganization.id,
        user_id: user.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        category: notification.category,
        action_url: notification.actionUrl,
        action_text: notification.actionText,
        metadata: notification.metadata || {}
      });
    } catch (error) {
      console.error('Error adding notification:', error);
      throw error;
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id ? { ...notification, read: true } : notification
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev =>
        prev.map(notification => ({ ...notification, read: true }))
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications(prev => prev.filter(notification => notification.id !== id));
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  };

  const clearAllRead = async () => {
    try {
      await notificationService.deleteAllRead();
      setNotifications(prev => prev.filter(notification => !notification.read));
    } catch (error) {
      console.error('Error clearing read notifications:', error);
      throw error;
    }
  };

  const updateSettings = async (newSettings: Partial<NotificationSettings>) => {
    try {
      const updated = await notificationService.updateNotificationSettings(newSettings);
      setSettings(updated);
    } catch (error) {
      console.error('Error updating notification settings:', error);
      throw error;
    }
  };

  const requestPermission = async (): Promise<NotificationPermission> => {
    return notificationService.requestNotificationPermission();
  };

  const refreshNotifications = async () => {
    await loadData();
  };

  const sendNotificationFromTemplate = async (
    templateName: string,
    userId: string,
    variables: Record<string, string> = {}
  ) => {
    if (!currentOrganization) return;

    try {
      await notificationService.sendNotificationFromTemplate(
        templateName,
        userId,
        currentOrganization.id,
        variables
      );
    } catch (error) {
      console.error('Error sending notification from template:', error);
      throw error;
    }
  };

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    loading,
    settings,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllRead,
    updateSettings,
    requestPermission,
    refreshNotifications,
    sendNotificationFromTemplate,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

// These hooks are convenience wrappers - use useNotifications() directly for better HMR compatibility