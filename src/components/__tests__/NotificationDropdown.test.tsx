import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import NotificationDropdown from '../NotificationDropdown';
import { NotificationContext } from '../../contexts/NotificationContext';

// Mock contexts
jest.mock('../../contexts/NotificationContext', () => ({
  NotificationContext: {
    Provider: ({ children }: { children: React.ReactNode }) => children
  }
}));

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  formatDistanceToNow: jest.fn(() => '2 hours ago')
}));

const mockNotificationContext = {
  notifications: [
    {
      id: '1',
      title: 'Meeting Started',
      message: 'Your meeting "Team Standup" has started',
      type: 'info' as const,
      category: 'meeting' as const,
      read: false,
      createdAt: new Date(),
      actionUrl: '/meetings/1'
    },
    {
      id: '2',
      title: 'Task Assigned',
      message: 'You have been assigned a new task',
      type: 'success' as const,
      category: 'task' as const,
      read: true,
      createdAt: new Date()
    }
  ],
  unreadCount: 1,
  loading: false,
  settings: null,
  addNotification: jest.fn(),
  markAsRead: jest.fn(),
  markAllAsRead: jest.fn(),
  deleteNotification: jest.fn(),
  clearAllRead: jest.fn(),
  updateSettings: jest.fn(),
  requestPermission: jest.fn(),
  refreshNotifications: jest.fn(),
  sendNotificationFromTemplate: jest.fn()
};

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <NotificationContext.Provider value={mockNotificationContext}>
        {component}
      </NotificationContext.Provider>
    </BrowserRouter>
  );
};

describe('NotificationDropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render notification bell with unread count', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    expect(bellButton).toBeInTheDocument();

    const badge = screen.getByText('1');
    expect(badge).toBeInTheDocument();
  });

  it('should open dropdown when bell is clicked', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByText('Meeting Started')).toBeInTheDocument();
    expect(screen.getByText('Task Assigned')).toBeInTheDocument();
  });

  it('should show unread count in header', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('1 unread notification')).toBeInTheDocument();
  });

  it('should mark notification as read when clicked', async () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const notification = screen.getByText('Meeting Started');
    fireEvent.click(notification);

    await waitFor(() => {
      expect(mockNotificationContext.markAsRead).toHaveBeenCalledWith('1');
      expect(mockNavigate).toHaveBeenCalledWith('/meetings/1');
    });
  });

  it('should mark notification as read using mark button', async () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const markButtons = screen.getAllByTitle('Mark as read');
    const markButton = markButtons[0];
    fireEvent.click(markButton);

    await waitFor(() => {
      expect(mockNotificationContext.markAsRead).toHaveBeenCalledWith('1');
    });
  });

  it('should delete notification', async () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const deleteButtons = screen.getAllByTitle('Delete');
    const deleteButton = deleteButtons[0];
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(mockNotificationContext.deleteNotification).toHaveBeenCalledWith('1');
    });
  });

  it('should mark all as read', async () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const markAllButton = screen.getByTitle('Mark all as read');
    fireEvent.click(markAllButton);

    await waitFor(() => {
      expect(mockNotificationContext.markAllAsRead).toHaveBeenCalled();
    });
  });

  it('should navigate to settings', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const settingsButton = screen.getByTitle('Notification settings');
    fireEvent.click(settingsButton);

    expect(mockNavigate).toHaveBeenCalledWith('/settings?tab=notifications');
  });

  it('should navigate to notifications page', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    const viewAllButton = screen.getByText('View All Notifications');
    fireEvent.click(viewAllButton);

    expect(mockNavigate).toHaveBeenCalledWith('/notifications');
  });

  it('should show loading state', () => {
    const loadingContext = { ...mockNotificationContext, loading: true };
    render(
      <BrowserRouter>
        <NotificationContext.Provider value={loadingContext}>
          <NotificationDropdown />
        </NotificationContext.Provider>
      </BrowserRouter>
    );

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('Loading notifications...')).toBeInTheDocument();
  });

  it('should show empty state', () => {
    const emptyContext = { ...mockNotificationContext, notifications: [] };
    render(
      <BrowserRouter>
        <NotificationContext.Provider value={emptyContext}>
          <NotificationDropdown />
        </NotificationContext.Provider>
      </BrowserRouter>
    );

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('No notifications')).toBeInTheDocument();
    expect(screen.getByText("You're all caught up!")).toBeInTheDocument();
  });

  it('should display notification categories with correct colors', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('meeting')).toHaveClass('bg-purple-100', 'text-purple-800');
    expect(screen.getByText('task')).toHaveClass('bg-green-100', 'text-green-800');
  });

  it('should close dropdown when clicking outside', () => {
    renderWithProviders(<NotificationDropdown />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(bellButton);

    expect(screen.getByText('Notifications')).toBeInTheDocument();

    // Click outside (simulate document click)
    fireEvent.click(document.body);

    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
  });
});