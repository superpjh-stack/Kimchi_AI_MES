import { create } from 'zustand';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
  duration?: number;
}

interface NotificationState {
  notifications: Notification[];
  add: (notification: Omit<Notification, 'id'>) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],

  add: (notification) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const duration = notification.duration ?? 5000;

    set((state) => ({
      notifications: [...state.notifications, { ...notification, id }],
    }));

    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, duration);
    }
  },

  remove: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  clear: () => {
    set({ notifications: [] });
  },
}));

// Convenience helpers
export const notify = {
  success: (message: string, title?: string) =>
    useNotificationStore.getState().add({ type: 'success', message, title }),
  error: (message: string, title?: string) =>
    useNotificationStore.getState().add({ type: 'error', message, title, duration: 8000 }),
  warning: (message: string, title?: string) =>
    useNotificationStore.getState().add({ type: 'warning', message, title }),
  info: (message: string, title?: string) =>
    useNotificationStore.getState().add({ type: 'info', message, title }),
};
