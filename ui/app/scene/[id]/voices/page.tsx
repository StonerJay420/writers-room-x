"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { NeonButton } from '../../../components/ui/Motion';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { useNotifications } from '../../../context/NotificationsContext';

interface VoiceLine {
  line_id: string;
  original: string;
  variants: { [key: string]: string };
}

/**
 * Voice simulator panel.  Displays each dialogue line with A/B/C
 * variant buttons.  User selections are persisted in localStorage
 * and recorded via API calls.  Once the user is satisfied with the
 * selections, they may commit the draft as a patch.  This page is
 * intentionally simple because the backend does not yet support
 * generating a real diff for the voice draft.
 */
export default function VoicesPage() {
  const params = useParams<{ id: string }>();
  const sceneId = params.id;
  const [lines, setLines] = useState<VoiceLine[]>([]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [committing, setCommitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { notify } = useNotifications();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const readOnly = process.env.NEXT_PUBLIC_READONLY === 'true';

  // Load existing selections from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`voiceChoices:${sceneId}`);
    if (saved) {
      try {
        const obj = JSON.parse(saved);
        if (obj && typeof obj === 'object') setSelected(obj);
      } catch (err) {
        /* ignore */
      }
    }
  }, [sceneId]);

  // Fetch voice simulation lines
  useEffect(() => {
    async function fetchLines() {
      setLoading(true);
      try {
        const res = await apiFetch<{ lines: VoiceLine[] }>(`/voices/simulate`, {
          method: 'POST',
          body: JSON.stringify({ scene_id: sceneId }),
        });
        setLines(res.lines || []);
      } catch (err: any) {
        setError('Unable to load voice simulation');
      } finally {
        setLoading(false);
      }
    }
    fetchLines();
  }, [sceneId]);

  // Persist selections to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(`voiceChoices:${sceneId}`, JSON.stringify(selected));
  }, [selected, sceneId]);

  async function handleSelect(lineId: string, choice: string) {
    setSelected((prev) => ({ ...prev, [lineId]: choice }));
    try {
      // Persist choice on the server
      await apiFetch<{ status: string }>(`/voices/choose`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: sceneId, line_id: lineId, choice }),
      });
    } catch (err) {
      // ignore errors silently for now
      notify('error', (err as any).message || 'Failed to record choice', (err as any).requestId);
    }
  }

  async function handleCommit() {
    if (readOnly) {
      notify('warning', 'Read‑Only mode: apply is disabled.');
      return;
    }
    setCommitting(true);
    setMessage(null);
    try {
      await apiFetch(`/patches/apply`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: sceneId, variant: 'voice_draft', commit_message: 'Apply voice draft' }),
      });
      notify('success', 'Voice draft committed successfully.');
      setMessage('Voice draft committed successfully.');
    } catch (err: any) {
      notify('error', err.message || 'Failed to commit voice draft', err.requestId);
      setMessage('Failed to commit voice draft.');
    } finally {
      setCommitting(false);
    }
  }

  // Determine if any selections differ from the original default (undefined)
  const hasSelections = Object.keys(selected).length > 0;

  return (
    <div>
      {loading ? (
        <p className="text-gray-400">Loading voice simulator…</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <div className="space-y-4">
          {lines.length === 0 ? (
            <p className="text-gray-400">No dialogue lines detected in this scene.</p>
          ) : (
            lines.map((line) => (
              <div key={line.line_id} className="border border-gray-700 rounded p-4 bg-gray-800">
                <p className="mb-2 text-sm text-gray-300">
                  <span className="font-mono text-gray-500 mr-2">{line.line_id}</span>
                  {line.original}
                </p>
                <div className="flex space-x-2">
                  {['A', 'B', 'C'].map((letter) => (
                    <button
                      key={letter}
                      onClick={() => handleSelect(line.line_id, letter)}
                      className={`px-2 py-1 rounded text-sm border border-gray-600 ${selected[line.line_id] === letter ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-indigo-700'}`}
                      aria-pressed={selected[line.line_id] === letter}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
          <div className="mt-4 flex items-center space-x-3">
            <NeonButton
              onClick={() => setConfirmOpen(true)}
              disabled={!hasSelections || committing}
              className={`px-4 py-2 rounded text-white text-sm ${!hasSelections || committing ? 'bg-gray-600 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
            >
              {committing ? 'Committing…' : 'Commit Selected Variants'}
            </NeonButton>
            {message && <span className="text-sm text-indigo-400">{message}</span>}
          </div>
          {/* Confirmation modal for committing the voice draft */}
          <ConfirmModal
            open={confirmOpen && hasSelections}
            onClose={() => setConfirmOpen(false)}
            onConfirm={() => {
              setConfirmOpen(false);
              handleCommit();
            }}
            title="Commit Voice Draft"
          >
            <p>Lines selected: {Object.keys(selected).length}</p>
            <p>Selections will be applied to create a new patch.</p>
          </ConfirmModal>
        </div>
      )}
    </div>
  );
}