"use client";

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';

// Optional diff viewer
const DiffViewer = dynamic(() => import('react-diff-viewer'), { ssr: false });

interface CharacterItem {
  id: string;
  name: string;
}

interface SceneResponse {
  meta: { id: string; [key: string]: any };
  text: string;
}

interface PovFlipResponse {
  alt_text: string;
  diff: string;
  notes: string;
}

export default function PovFlipPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [selectedChar, setSelectedChar] = useState('');
  const [original, setOriginal] = useState('');
  const [altText, setAltText] = useState('');
  const [diff, setDiff] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'diff'>('split');

  useEffect(() => {
    // Fetch characters
    apiFetch<CharacterItem[]>('/characters')
      .then((res) => {
        setCharacters(res);
        if (res.length > 0) setSelectedChar(res[0].id);
      })
      .catch((err: any) => {
        notify('error', err.message || 'Failed to load characters', err.requestId);
      });
    // Fetch original scene
    apiFetch<SceneResponse>(`/scenes/${sceneId}`)
      .then((res) => {
        setOriginal(res.text || '');
      })
      .catch((err: any) => {
        notify('error', err.message || 'Failed to load scene', err.requestId);
      });
  }, [sceneId, notify]);

  const runFlip = () => {
    if (!selectedChar) return;
    setLoading(true);
    setError(null);
    apiFetch<PovFlipResponse>('/creative/pov_flip', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId, new_character_id: selectedChar }),
    })
      .then((res) => {
        setAltText(res.alt_text);
        setDiff(res.diff);
        setNotes(res.notes);
        notify('success', 'POV flip generated');
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to flip POV', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">POV Flip</h1>
      <div className="flex flex-wrap items-end gap-3">
        <select
          value={selectedChar}
          onChange={(e) => setSelectedChar(e.target.value)}
          className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary"
        >
          {characters.map((char) => (
            <option key={char.id} value={char.id}>
              {char.name}
            </option>
          ))}
        </select>
        <button
          className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default"
          onClick={runFlip}
          disabled={loading || !selectedChar}
        >
          {loading ? 'Flipping…' : 'Run POV Flip'}
        </button>
        {altText && (
          <div className="flex items-center space-x-2 ml-auto">
            <label className="text-sm">View:</label>
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as any)}
              className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary"
            >
              <option value="split">Split</option>
              <option value="diff">Diff</option>
            </select>
          </div>
        )}
      </div>
      {error && <div className="text-error">Error: {error}</div>}
      {altText && (
        <div className="space-y-3">
          {viewMode === 'split' ? (
            <div className="flex flex-col md:flex-row gap-4">
              <div className="md:w-1/2">
                <h2 className="font-semibold mb-1">Original</h2>
                <pre className="bg-bg-panel p-3 rounded whitespace-pre-wrap text-sm overflow-auto" style={{ maxHeight: '300px' }}>
                  {original}
                </pre>
              </div>
              <div className="md:w-1/2">
                <h2 className="font-semibold mb-1">Flipped ({selectedChar})</h2>
                <pre className="bg-bg-panel p-3 rounded whitespace-pre-wrap text-sm overflow-auto" style={{ maxHeight: '300px' }}>
                  {altText}
                </pre>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="font-semibold mb-2">Unified Diff</h2>
              <pre className="bg-bg-panel p-3 rounded whitespace-pre-wrap text-sm overflow-auto">
                {diff}
              </pre>
            </div>
          )}
          <div className="glass rounded p-3">
            <h3 className="font-semibold mb-1">Notes</h3>
            <p className="text-sm whitespace-pre-wrap">{notes}</p>
          </div>
        </div>
      )}
    </div>
  );
}