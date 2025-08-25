"use client";

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, LayoutGroup } from 'framer-motion';

/**
 * Layout for individual scene pages.  Provides a tabbed navigation
 * bar that allows switching between the main review, reviewer notes,
 * debate transcript and voice simulator panels for a given scene.
 *
 * Next.js will render any child page inside this layout.  The
 * currently selected tab is highlighted based on the URL path.  This
 * component is a client component because it relies on the
 * `usePathname` hook to determine the active route segment.
 */
export default function SceneLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  // Derive the scene id from the pathname.  Paths are of the form
  // `/scene/<id>` or `/scene/<id>/<subroute>`.
  const segments = pathname.split('/').filter(Boolean);
  const sceneId = segments[1] ?? '';
  // Determine which tab is active based on the third segment
  const sub = segments[2] ?? '';
  const tabs = [
    { key: '', label: 'Review', href: `/scene/${sceneId}` },
    { key: 'reviewers', label: 'Reviewers', href: `/scene/${sceneId}/reviewers` },
    { key: 'debate', label: 'Debate', href: `/scene/${sceneId}/debate` },
    { key: 'voices', label: 'Voices', href: `/scene/${sceneId}/voices` },
    { key: 'coauthor', label: 'Co‑Author', href: `/scene/${sceneId}/coauthor` },
    { key: 'reimagine', label: 'Reimagine', href: `/scene/${sceneId}/reimagine` },
    { key: 'symbols', label: 'Symbols', href: `/scene/${sceneId}/symbols` },
    { key: 'pov_flip', label: 'POV Flip', href: `/scene/${sceneId}/pov_flip` },
    { key: 'dialogue_improv', label: 'Improv', href: `/scene/${sceneId}/dialogue_improv` },
    { key: 'moodboard', label: 'Moodboard', href: `/scene/${sceneId}/moodboard` },
    { key: 'foreshadow', label: 'Foreshadow', href: `/scene/${sceneId}/foreshadow` },
    { key: 'chaos', label: 'Chaos', href: `/scene/${sceneId}/chaos` },
  ];
  return (
    <div className="p-4">
      {/* Tab bar with animated underline */}
      <nav className="relative mb-4 border-b border-gray-700 flex space-x-4" aria-label="Scene tabs">
        <LayoutGroup id="scene-tabs">
          {tabs.map(({ key, label, href }) => {
            const active = sub === key || (key === '' && sub === '');
            return (
              <Link
                key={key}
                href={href}
                className={`relative pb-2 text-sm font-medium transition-colors ${active ? 'text-indigo-300' : 'text-gray-400 hover:text-indigo-300'}`}
                aria-current={active ? 'page' : undefined}
              >
                {label}
                {active && (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-indigo-500"
                  />
                )}
              </Link>
            );
          })}
        </LayoutGroup>
      </nav>
      {children}
    </div>
  );
}