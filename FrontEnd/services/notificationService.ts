import api from './api';

export interface NotificationDTO {
  id: number;
  userId: number;
  title: string;
  message: string;
  notificationType?: string;
  iconName?: string;
  iconColor?: string;
  read: boolean;
  relatedEntityId?: number;
  relatedEntityType?: string;
  createdAt: string;
  readAt?: string;
  timeAgo?: string;
}

export interface NotificationRequestDTO {
  title: string;
  message: string;
  notificationType?: string;
  iconName?: string;
  iconColor?: string;
  relatedEntityId?: number;
  relatedEntityType?: string;
}

/**
 * Get all notifications for the authenticated user
 */
export async function getNotifications(): Promise<NotificationDTO[]> {
  try {
    const response = await api.get<NotificationDTO[]>('/api/v1/notifications', {
      params: {
        page: 0,
        size: 1000, // Get all notifications
      },
    });
    return response.data || [];
  } catch (error) {
    console.error('Error fetching notifications:', error);
    throw error;
  }
}

/**
 * Get unread notifications count
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const response = await api.get<number>('/api/v1/notifications/unread-count');
    return response.data || 0;
  } catch (error) {
    console.error('Error fetching unread count:', error);
    return 0; // Return 0 on error to prevent UI issues
  }
}

/**
 * Mark a notification as read
 */
export async function markNotificationAsRead(notificationId: number): Promise<NotificationDTO> {
  try {
    const response = await api.put<NotificationDTO>(`/api/v1/notifications/${notificationId}/read`);
    return response.data;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(): Promise<void> {
  try {
    await api.put('/api/v1/notifications/mark-all-read');
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: number): Promise<void> {
  try {
    await api.delete(`/api/v1/notifications/${notificationId}`);
  } catch (error) {
    console.error('Error deleting notification:', error);
    throw error;
  }
}

/**
 * Create a notification (for testing or admin use)
 */
export async function createNotification(request: NotificationRequestDTO): Promise<NotificationDTO> {
  try {
    const response = await api.post<NotificationDTO>('/api/v1/notifications', request);
    return response.data;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

