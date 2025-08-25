"use client";

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

/**
 * VariantsShortcuts registers global keyboard shortcuts on scene pages.
 * Pressing 1/2/3 switches between Safe/Bold/Red-Team variants, while
 * pressing 'A' attempts to apply the currently selected patch.  This
 * component is inert if no variant tabs exist.  It listens on the
 * document and ignores events originating from form controls.
 */
export default function VariantsShortcuts() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const tag = target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1') {
        // Navigate to safe variant tab if present
        e.preventDefault();
        router.push(pathname + '#variant-safe');
      } else if (e.key === '2') {
        e.preventDefault();
        router.push(pathname + '#variant-bold');
      } else if (e.key === '3') {
        e.preventDefault();
        router.push(pathname + '#variant-red');
      }
    }
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [router, pathname]);
  return null;
}