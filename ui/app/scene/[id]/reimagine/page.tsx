"use client";

import { useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';

interface ReimagineResponse {
  label: string;
  text: string;
  rationale: string;
}

const GENRE_COLORS: Record<string, string> = {
  noir: '#4B4B4B',
  horror: '#8B0000',
  romance: '#DB7093',
  farce: '#FFD700',
  epic_fantasy: '#4682B4',
  literary: '#556B2F',
};

export default function ReimaginePage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [genre, setGenre] = useState('noir');
  const [result, setResult] = useState<ReimagineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runReimagine = () => {
    setLoading(true);
    setError(null);
    apiFetch<ReimagineResponse>('/creative/reimagine', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId, genre }),
    })
      .then((res) => {
        setResult(res);
        notify('success', `Scene reimagined as ${genre}`);
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to reimagine scene', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  const downloadMd = () => {
    if (!result) return;
    const content = `# ${result.label.toUpperCase()}\n\n${result.text}\n\nRationale:\n${result.rationale}`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sceneId}_${genre}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const accentColor = GENRE_COLORS[genre] || '#8A2BE2';

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Genre Reimagination</h1>
      <div className="flex items-center space-x-3">
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary"
        >
          {Object.keys(GENRE_COLORS).map((g) => (
            <option key={g} value={g}>
              {g.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <button
          className="neon-hover px-3 py-1 rounded"
          style={{ backgroundColor: accentColor, color: '#0B0C10' }}
          onClick={runReimagine}
          disabled={loading}
        >
          {loading ? 'Reimagining…' : 'Run'}
        </button>
        {result && (
          <button
            className="neon-hover px-3 py-1 rounded bg-accent-secondary text-bg-default"
            onClick={downloadMd}
          >
            Export
          </button>
        )}
      </div>
      {error && <div className="text-error">Error: {error}</div>}
      {result && (
        <div className="space-y-3 mt-3">
          <div className="glass rounded p-4" style={{ borderColor: accentColor, borderWidth: '1px' }}>
            <h2 className="font-semibold mb-2">Reimagined Text</h2>
            <div className="whitespace-pre-wrap text-sm max-h-80 overflow-y-auto">
              {result.text}
            </div>
          </div>
          <div className="glass rounded p-4">
            <h2 className="font-semibold mb-2">Rationale</h2>
            <p className="text-sm whitespace-pre-wrap">{result.rationale}</p>
          </div>
        </div>
      )}
    </div>
  );
}