'use client';

import { useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useNotificationStore, type Notification } from '@/stores/useNotificationStore';

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const styleMap = {
  success: {
    container: 'bg-white border-success',
    icon: 'text-success',
    title: 'text-gray-900',
    message: 'text-gray-600',
  },
  error: {
    container: 'bg-white border-danger',
    icon: 'text-danger',
    title: 'text-gray-900',
    message: 'text-gray-600',
  },
  warning: {
    container: 'bg-white border-warning',
    icon: 'text-warning',
    title: 'text-gray-900',
    message: 'text-gray-600',
  },
  info: {
    container: 'bg-white border-info',
    icon: 'text-info',
    title: 'text-gray-900',
    message: 'text-gray-600',
  },
};

function ToastItem({ notification }: { notification: Notification }) {
  const { remove } = useNotificationStore();
  const Icon = iconMap[notification.type];
  const styles = styleMap[notification.type];

  return (
    <div
      className={twMerge(
        'flex items-start gap-3 w-full max-w-sm rounded-xl border-l-4 bg-white p-4 shadow-lg animate-fade-in',
        styles.container
      )}
      role="alert"
    >
      <Icon className={twMerge('h-5 w-5 flex-shrink-0 mt-0.5', styles.icon)} />
      <div className="flex-1 min-w-0">
        {notification.title && (
          <p className={twMerge('text-sm font-semibold', styles.title)}>
            {notification.title}
          </p>
        )}
        <p className={twMerge('text-sm', notification.title ? 'mt-0.5 ' + styles.message : styles.title)}>
          {notification.message}
        </p>
      </div>
      <button
        onClick={() => remove(notification.id)}
        className="flex-shrink-0 rounded p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        aria-label="닫기"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { notifications } = useNotificationStore();

  if (notifications.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {notifications.map((notification) => (
        <div key={notification.id} className="pointer-events-auto">
          <ToastItem notification={notification} />
        </div>
      ))}
    </div>
  );
}
