"use client";

import { ReactNode } from 'react';

/**
 * ConfirmModal presents a simple confirmation dialog.  It renders
 * when `open` is true and calls `onConfirm` if the user presses
 * the affirmative button.  Callers must control the `open` state
 * externally.  Additional details about the operation can be
 * displayed via the `children` prop.  The modal covers the entire
 * viewport and is inaccessible via keyboard navigation when
 * hidden.
 */
export default function ConfirmModal({
  open,
  title,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title?: string;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-gray-800 border border-gray-600 p-6 rounded shadow-lg max-w-md w-full">
        {title && <h3 className="text-lg font-semibold text-indigo-300 mb-2">{title}</h3>}
        <div className="text-sm text-gray-200 space-y-2">{children}</div>
        <div className="mt-4 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-gray-600 text-sm text-gray-200 hover:bg-gray-500"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
            }}
            className="px-3 py-1.5 rounded bg-indigo-600 text-sm text-white hover:bg-indigo-700"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}