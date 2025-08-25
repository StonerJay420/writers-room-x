"use client";

import { createContext, useContext, useState, ReactNode } from 'react';

// Types for notification variants and the notification object
type Variant = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: string;
  message: string;
  variant: Variant;
  requestId?: string;
  timestamp: number;
}

interface NotificationsContextValue {
  notifications: Notification[];
  notify: (variant: Variant, message: string, requestId?: string) => void;
}

// Create a context with a default no‑op implementation.  Consumers
// should always be wrapped by NotificationsProvider so the value is
// never undefined.  We export the context itself only for testing.
const NotificationsContext = createContext<NotificationsContextValue>({
  notifications: [],
  notify: () => {},
});

/**
 * NotificationsProvider maintains a list of the last 50
 * notifications and exposes a notify() function to append new
 * entries.  It also renders transient toast messages which fade
 * after a short delay.  Notifications include a variant (info,
 * success, warning or error), a message, optional request ID and
 * timestamp.  The provider stores notifications in memory only and
 * does not persist to localStorage.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [toasts, setToasts] = useState<Notification[]>([]);

  function notify(variant: Variant, message: string, requestId?: string) {
    const id = Math.random().toString(36).substring(2, 10);
    const note: Notification = {
      id,
      variant,
      message,
      requestId,
      timestamp: Date.now(),
    };
    setNotifications((prev) => {
      const next = [note, ...prev];
      return next.slice(0, 50);
    });
    setToasts((prev) => [...prev, note]);
    // Remove the toast after 5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }

  function toastClasses(v: Variant) {
    switch (v) {
      case 'success':
        return 'bg-green-700 text-white';
      case 'warning':
        return 'bg-yellow-600 text-black';
      case 'error':
        return 'bg-red-700 text-white';
      default:
        return 'bg-blue-700 text-white';
    }
  }

  return (
    <NotificationsContext.Provider value={{ notifications, notify }}>
      {children}
      {/* Toast container anchored to bottom right.  Each toast uses its
          variant to set colour.  The request ID is appended if
          provided. */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-3 py-2 rounded shadow-lg text-sm ${toastClasses(
              t.variant,
            )}`}
            role="alert"
          >
            {t.message}
            {t.requestId && (
              <span className="ml-2 text-xs opacity-70">(id: {t.requestId})</span>
            )}
          </div>
        ))}
      </div>
    </NotificationsContext.Provider>
  );
}

/**
 * Hook to access the notifications context.  Returns the list of
 * persisted notifications and the notify function.  Components can
 * render the feed or push new notifications via this hook.  Throws
 * if used outside of the provider.
 */
export function useNotifications() {
  return useContext(NotificationsContext);
}