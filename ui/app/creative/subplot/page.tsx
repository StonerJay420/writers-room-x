"use client";

import { useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { useNotifications } from '../../../context/NotificationsContext';

interface SubplotResponse {
  subplot_id: string;
  description: string;
  anchor_scenes: string[];
}

export default function SubplotPage() {
  const { notify } = useNotifications();
  const [seedScene, setSeedScene] = useState('');
  const [span, setSpan] = useState(4);
  const [result, setResult] = useState<SubplotResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSubplot = () => {
    if (!seedScene) {
      notify('warning', 'Enter a seed scene ID');
      return;
    }
    setLoading(true);
    setError(null);
    apiFetch<SubplotResponse>('/creative/subplot', {
      method: 'POST',
      body: JSON.stringify({ seed_scene_id: seedScene, span }),
    })
      .then((res) => {
        setResult(res);
        notify('success', 'Subplot proposed');
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to propose subplot', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${result.subplot_id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Subplot Weaving</h1>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-sm mb-1" htmlFor="seed">Seed Scene ID</label>
          <input
            id="seed"
            type="text"
            value={seedScene}
            onChange={(e) => setSeedScene(e.target.value)}
            className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary"
          />
        </div>
        <div>
          <label className="block text-sm mb-1" htmlFor="span">Span</label>
          <input
            id="span"
            type="number"
            min={2}
            max={10}
            value={span}
            onChange={(e) => setSpan(parseInt(e.target.value, 10))}
            className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary w-20"
          />
        </div>
        <button
          className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default"
          onClick={runSubplot}
          disabled={loading}
        >
          {loading ? 'Creating…' : 'Generate'}
        </button>
        {result && (
          <button
            className="neon-hover px-3 py-1 rounded bg-accent-secondary text-bg-default"
            onClick={exportJson}
          >
            Export JSON
          </button>
        )}
      </div>
      {error && <div className="text-error">Error: {error}</div>}
      {result && (
        <div className="mt-4 glass rounded p-4 space-y-2">
          <h2 className="font-semibold">{result.subplot_id}</h2>
          <p className="text-sm text-text-muted">{result.description}</p>
          <div className="flex flex-wrap items-center gap-2">
            {result.anchor_scenes.map((sid, idx) => (
              <span key={sid} className="px-2 py-1 bg-accent-primary text-bg-default rounded-full text-xs">
                {sid}
                {idx < result.anchor_scenes.length - 1 && <span className="mx-1">→</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}