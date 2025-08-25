"use client";

import { ReactNode } from 'react';

/**
 * ShortcutsModal displays a list of supported keyboard shortcuts for
 * the scene page.  It is shown when the user presses '?' and can be
 * dismissed via the Close button or pressing Escape.  The modal
 * covers the entire viewport.
 */
export default function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-gray-800 border border-gray-600 p-6 rounded max-w-sm w-full shadow-lg">
        <h2 className="text-lg font-semibold text-indigo-300 mb-3">Keyboard Shortcuts</h2>
        <ul className="space-y-2 text-sm text-gray-200">
          <li><span className="font-mono">g then s</span> – Go to Scene</li>
          <li><span className="font-mono">r then p</span> – Run Pass</li>
          <li><span className="font-mono">v 1 / v 2 / v 3</span> – Switch to Safe / Bold / Red‑Team</li>
          <li><span className="font-mono">a then s</span> – Apply Safe patch</li>
          <li><span className="font-mono">?</span> – Show this help</li>
        </ul>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}