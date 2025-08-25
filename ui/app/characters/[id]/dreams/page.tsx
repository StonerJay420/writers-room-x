"use client";

import { useState } from 'react';
import { apiFetch } from '../../../../../lib/api';
import { useNotifications } from '../../../../../context/NotificationsContext';

interface DreamResponse {
  sequence: string;
  interpretation: string;
}

interface DreamRecord extends DreamResponse {
  timestamp: string;
}

export default function DreamsPage({ params }: { params: { id: string } }) {
  const charId = params.id;
  const { notify } = useNotifications();
  const [dreams, setDreams] = useState<DreamRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateDream = () => {
    setLoading(true);
    setError(null);
    apiFetch<DreamResponse>('/creative/dreamscape', {
      method: 'POST',
      body: JSON.stringify({ character_id: charId }),
    })
      .then((res) => {
        const timestamp = new Date().toISOString();
        setDreams((prev) => [...prev, { ...res, timestamp }]);
        notify('success', 'Dream generated');
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to generate dream', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  const downloadMd = (record: DreamRecord) => {
    const filename = `${charId}_dream_${record.timestamp.replace(/[:.]/g, '')}.md`;
    const content = `# Dream Sequence (${record.timestamp})\n\n${record.sequence}\n\nInterpretation:\n${record.interpretation}`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Dreamscapes</h1>
      <button
        className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default"
        onClick={generateDream}
        disabled={loading}
      >
        {loading ? 'Generating…' : 'Generate Dream'}
      </button>
      {error && <div className="text-error">Error: {error}</div>}
      {dreams.length === 0 && <p className="text-sm text-text-muted">No dreams generated yet.</p>}
      {dreams.map((record, idx) => (
        <div key={idx} className="glass p-4 rounded border border-bg-panel">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-semibold">{new Date(record.timestamp).toLocaleString()}</h2>
            <button
              className="neon-hover px-2 py-1 rounded bg-accent-secondary text-bg-default text-xs"
              onClick={() => downloadMd(record)}
            >
              Download
            </button>
          </div>
          <div className="mb-2 whitespace-pre-wrap italic text-sm leading-relaxed">
            {record.sequence}
          </div>
          <div className="text-xs text-text-muted">Interpretation: {record.interpretation}</div>
        </div>
      ))}
    </div>
  );
}