"use client";

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';

// Dynamically load diff viewer to avoid SSR
const DiffViewer = dynamic(() => import('react-diff-viewer'), { ssr: false });

interface PersonasMap {
  [key: string]: { label: string; temp?: number };
}

interface RewriteResponse {
  diff: string;
  rationale: string[];
  persona: string;
}

export default function CoAuthorPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [personas, setPersonas] = useState<PersonasMap>({});
  const [personaKey, setPersonaKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [diff, setDiff] = useState('');
  const [rationale, setRationale] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<PersonasMap>('/configs/personas')
      .then((res) => {
        if (!mounted) return;
        setPersonas(res);
        // pick first persona by default
        const keys = Object.keys(res);
        if (keys.length > 0) setPersonaKey(keys[0]);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Failed to load personas', err.requestId);
      });
    return () => {
      mounted = false;
    };
  }, [notify]);

  const runRewrite = () => {
    if (!personaKey) return;
    setLoading(true);
    setError(null);
    apiFetch<RewriteResponse>('/creative/coauthor', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId, persona: personaKey }),
    })
      .then((res) => {
        setDiff(res.diff);
        setRationale(res.rationale || []);
        notify('success', `Rewrote scene using ${res.persona}`);
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to rewrite scene', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  const downloadPatch = () => {
    const blob = new Blob([diff], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sceneId}_${personaKey}.patch`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Co‑Author Rewrite</h1>
      {error && <div className="text-error">Error: {error}</div>}
      <div className="flex items-center space-x-4">
        <select
          className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary"
          value={personaKey}
          onChange={(e) => setPersonaKey(e.target.value)}
        >
          {Object.entries(personas).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
        <button
          className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default"
          onClick={runRewrite}
          disabled={loading || !personaKey}
        >
          {loading ? 'Rewriting…' : 'Run Rewrite'}
        </button>
        {diff && (
          <button
            className="neon-hover px-3 py-1 rounded bg-accent-secondary text-bg-default"
            onClick={downloadPatch}
          >
            Export Patch
          </button>
        )}
      </div>
      {diff && (
        <div className="mt-4 space-y-2">
          <h2 className="font-semibold">Unified Diff</h2>
          {/* Provide keys to avoid SSR mismatch */}
          <DiffViewer oldValue="" newValue="" splitView={false} disableWordDiff={false} useDarkTheme={true} renderContent={() => null} />
          {/* For unified diff, react-diff-viewer expects oldValue and newValue, but
             we have a unified diff string. We render it inside a pre instead. */}
          <pre className="whitespace-pre-wrap bg-bg-panel p-2 rounded text-sm overflow-auto border border-bg-panel">
            {diff}
          </pre>
          {rationale.length > 0 && (
            <div>
              <h3 className="font-semibold mt-2">Rationale</h3>
              <ul className="list-disc list-inside text-sm">
                {rationale.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}