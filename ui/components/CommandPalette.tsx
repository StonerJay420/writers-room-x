"use client";

import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useRouter, usePathname } from 'next/navigation';
import { apiFetch } from '../lib/api';
import ConfirmModal from './ui/ConfirmModal';
import { useNotifications } from '../context/NotificationsContext';

interface SceneListItem {
  id: string;
  location?: string;
}

/**
 * CommandPalette provides a global command interface using cmdk.  It
 * listens for the Ctrl/Cmd+K shortcut to open and allows the user to
 * navigate between scenes, run passes, apply patches and open
 * dashboard pages.  For simplicity, run/apply actions show a native
 * alert on completion rather than integrating with a toast system.
 */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [sceneList, setSceneList] = useState<SceneListItem[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  // Access the global notifications API and determine read‑only mode.
  const { notify } = useNotifications();
  const readOnly = process.env.NEXT_PUBLIC_READONLY === 'true';

  // State to hold which variant is awaiting confirmation for apply
  const [confirmVariant, setConfirmVariant] = useState<string | null>(null);

  // Fetch scene list once when the palette mounts
  useEffect(() => {
    async function fetchScenes() {
      try {
        const scenes = await apiFetch<any[]>('/scenes');
        const items = scenes.map((s) => ({ id: s.id, location: s.location }));
        setSceneList(items);
      } catch (_) {
        // ignore
      }
    }
    fetchScenes();
  }, []);

  // Toggle palette with Ctrl+K / Cmd+K
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Determine current scene ID from path if on a scene page
  const currentSceneId = pathname.startsWith('/scene/') ? pathname.split('/')[2] : null;

  async function runPass() {
    if (!currentSceneId) return;
    if (readOnly) {
      notify('warning', 'Read‑Only mode: run pass is disabled.');
      return;
    }
    try {
      await apiFetch(`/passes/run`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: currentSceneId, agents: ['lore_archivist','grim_editor','tone_metrics'], edge_intensity: 1 }),
      });
      notify('success', 'Pass started');
    } catch (err: any) {
      notify('error', err.message || 'Failed to run pass', err.requestId);
    }
  }
  async function applyVariant(variant: string) {
    if (!currentSceneId) return;
    if (readOnly) {
      notify('warning', 'Read‑Only mode: apply is disabled.');
      return;
    }
    try {
      await apiFetch(`/patches/apply`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: currentSceneId, variant, commit_message: `Apply ${variant} patch` }),
      });
      notify('success', `Applied ${variant} patch`);
    } catch (err: any) {
      notify('error', err.message || `Failed to apply ${variant} patch`, err.requestId);
    }
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Global command palette"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black bg-opacity-50"
    >
      <div className="max-w-lg w-full bg-gray-900 rounded shadow-lg border border-gray-700">
        <Command.Input
          placeholder="Type a command or search…"
          autoFocus
          className="w-full px-3 py-2 bg-gray-800 text-gray-200 placeholder-gray-500 outline-none"
        />
        <Command.List className="max-h-80 overflow-y-auto">
          <Command.Empty className="p-3 text-gray-500">No results.</Command.Empty>
          {/* Scenes group */}
          <Command.Group heading="Scenes" className="p-2">
            {sceneList.map((s) => (
              <Command.Item
                key={s.id}
                value={s.id}
                onSelect={() => {
                  setOpen(false);
                  router.push(`/scene/${s.id}`);
                }}
                className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700"
              >
                <span>{s.id}</span>
                <span className="text-xs text-gray-500">↵</span>
              </Command.Item>
            ))}
          </Command.Group>
          {/* Actions group */}
          <Command.Group heading="Actions" className="p-2">
            <Command.Item
              onSelect={() => {
                setOpen(false);
                runPass();
              }}
              disabled={!currentSceneId}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700 disabled:opacity-50"
            >
              <span>Run Pass</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setOpen(false);
                setConfirmVariant('safe');
              }}
              disabled={!currentSceneId}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700 disabled:opacity-50"
            >
              <span>Apply Safe</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setOpen(false);
                setConfirmVariant('bold');
              }}
              disabled={!currentSceneId}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700 disabled:opacity-50"
            >
              <span>Apply Bold</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setOpen(false);
                setConfirmVariant('red_team');
              }}
              disabled={!currentSceneId}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700 disabled:opacity-50"
            >
              <span>Apply Red-Team</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
          </Command.Group>
          {/* Navigation group */}
          <Command.Group heading="Navigate" className="p-2">
            <Command.Item
              onSelect={() => {
                setOpen(false);
                router.push('/beatmap');
              }}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700"
            >
              <span>Open Beatmap</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setOpen(false);
                router.push('/reports');
              }}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700"
            >
              <span>Open Reports</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setOpen(false);
                router.push('/');
              }}
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none rounded hover:bg-gray-700"
            >
              <span>Open Dashboard</span>
              <span className="text-xs text-gray-500">↵</span>
            </Command.Item>
          </Command.Group>
        </Command.List>
      </div>
    </Command.Dialog>
      {/* Confirm modal for applying a variant from the command palette */}
      <ConfirmModal
        open={confirmVariant !== null && !!currentSceneId}
        onClose={() => setConfirmVariant(null)}
        onConfirm={() => {
          if (confirmVariant) {
            applyVariant(confirmVariant);
          }
          setConfirmVariant(null);
        }}
        title="Confirm Apply Patch"
      >
        <p>
          You are about to apply the <span className="font-semibold">{confirmVariant}</span>{' '}
          variant to scene {currentSceneId}.
        </p>
        <p>This action will modify the manuscript.</p>
      </ConfirmModal>
  );
}