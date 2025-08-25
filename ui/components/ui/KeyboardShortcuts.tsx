"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ShortcutsModal from './ShortcutsModal';
import { useNotifications } from '../../context/NotificationsContext';

/**
 * KeyboardShortcuts listens for sequential key combos on scene pages.
 * Supported commands:
 *  - g then s → prompt for a scene ID and navigate
 *  - r then p → notify user to run a pass (does not auto-run to avoid destructive action)
 *  - v then 1/2/3 → set the location hash to select Safe/Bold/Red variants
 *  - a then s → click the Apply Patch button (if present)
 *  - ? → open the shortcuts help modal
 *
 * The component uses a one‑second timeout to detect two‑key combos.
 */
export default function KeyboardShortcuts() {
  const router = useRouter();
  const { notify } = useNotifications();
  const [lastKey, setLastKey] = useState<string>('');
  const [timer, setTimer] = useState<NodeJS.Timeout | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const tag = target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === '?') {
        e.preventDefault();
        setShowHelp(true);
        return;
      }
      // If no pending key, start a sequence for g,r,v,a
      if (!lastKey) {
        if (['g', 'r', 'v', 'a'].includes(key)) {
          setLastKey(key);
          if (timer) clearTimeout(timer);
          setTimer(setTimeout(() => setLastKey(''), 1000));
        }
      } else {
        const combo = lastKey + key;
        setLastKey('');
        if (timer) {
          clearTimeout(timer);
          setTimer(null);
        }
        switch (combo) {
          case 'gs':
            e.preventDefault();
            {
              const id = prompt('Enter scene ID to open:');
              if (id) router.push(`/scene/${id}`);
            }
            break;
          case 'rp':
            e.preventDefault();
            notify('info', 'Use the Run Pass button or command palette to run passes.');
            break;
          case 'v1':
            e.preventDefault();
            window.location.hash = '#variant-safe';
            break;
          case 'v2':
            e.preventDefault();
            window.location.hash = '#variant-bold';
            break;
          case 'v3':
            e.preventDefault();
            window.location.hash = '#variant-red';
            break;
          case 'as':
            e.preventDefault();
            {
              // Try to find a button with text "Apply Patch" and click it.  This
              // triggers the same confirmation modal as a normal click.
              const btn = Array.from(document.querySelectorAll('button')).find((el) =>
                el.textContent?.trim().toLowerCase() === 'apply patch',
              ) as HTMLElement | undefined;
              btn?.click();
            }
            break;
        }
      }
    }
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
      if (timer) clearTimeout(timer);
    };
  }, [lastKey, timer, router, notify]);

  return showHelp ? <ShortcutsModal onClose={() => setShowHelp(false)} /> : null;
}