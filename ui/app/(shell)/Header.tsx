"use client";

import Link from 'next/link';
import { useState, useEffect } from 'react';
import NotificationsDrawer from '../../components/ui/NotificationsDrawer';
import { useNotifications } from '../../context/NotificationsContext';

/**
 * Header component for the Writers' Room X UI shell.  Displays the
 * application wordmark and provides a slot for navigation in future
 * prompts.  Colors are pulled from CSS variables allowing override
 * via environment variables.
 */
export default function Header() {
  const [open, setOpen] = useState(false);
  const { notifications } = useNotifications();
  // Toggle drawer via 'n' key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  return (
    <header className="flex items-center justify-between py-4 px-4 border-b border-gray-700 relative">
      <Link href="/" className="text-2xl font-bold" style={{ color: 'var(--color-accent-primary)' }}>
        Writers’ Room X
      </Link>
      <div className="flex items-center space-x-4">
        {/* Bell icon triggers notifications drawer */}
        <button
          aria-label="Notifications"
          onClick={() => setOpen((prev) => !prev)}
          className="relative text-lg"
        >
          🔔
          {notifications.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xxs px-1 rounded-full">
              {notifications.length}
            </span>
          )}
        </button>
      </div>
      <NotificationsDrawer open={open} onClose={() => setOpen(false)} />
    </header>
  );
}