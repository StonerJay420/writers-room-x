"use client";

import { useState, useEffect } from 'react';
import { useNotifications } from '../../context/NotificationsContext';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function NotificationsDrawer({ open, onClose }: DrawerProps) {
  const { notifications } = useNotifications();
  // Group notifications by date (YYYY-MM-DD)
  const grouped = notifications.reduce((acc: Record<string, typeof notifications>, notif) => {
    const date = new Date(notif.timestamp).toISOString().slice(0, 10);
    acc[date] = acc[date] || [];
    acc[date].push(notif);
    return acc;
  }, {});
  // Sort dates descending
  const sortedDates = Object.keys(grouped).sort((a, b) => (a < b ? 1 : -1));
  return (
    <div
      className={`fixed top-0 right-0 h-full w-80 bg-gray-900 border-l border-gray-700 shadow-xl transform transition-transform duration-300 z-40 ${open ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h2 className="text-lg font-bold">Notifications</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-200">✕</button>
      </div>
      <div className="overflow-y-auto h-full p-4 space-y-4">
        {sortedDates.length === 0 && <p className="text-sm text-gray-500">No notifications yet.</p>}
        {sortedDates.map((date) => (
          <div key={date}>
            <h3 className="text-xs uppercase text-gray-500 mb-2">{date}</h3>
            <ul className="space-y-2">
              {grouped[date].map((notif, idx) => (
                <li key={idx} className="bg-gray-800 p-2 rounded border border-gray-700">
                  <div className="text-xs text-gray-400 mb-1">{notif.type.toUpperCase()}</div>
                  <div className="text-sm">{notif.message}</div>
                  {notif.requestId && (
                    <div className="text-xxs text-gray-500 mt-1">Req ID: {notif.requestId}</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}