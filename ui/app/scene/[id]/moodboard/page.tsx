"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';

interface MoodboardResponse {
  tags: string[];
  prompts: string[];
}

export default function MoodboardPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [data, setData] = useState<MoodboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<MoodboardResponse>('/creative/moodboard', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId }),
    })
      .then((res) => {
        if (!mounted) return;
        setData(res);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Failed to generate moodboard', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [sceneId, notify]);

  const copyTag = (tag: string) => {
    navigator.clipboard.writeText(tag);
    notify('success', `Copied: ${tag}`);
  };
  const copyAllPrompts = () => {
    if (!data) return;
    navigator.clipboard.writeText(data.prompts.join('\n'));
    notify('success', 'All prompts copied');
  };

  if (loading) return <div className="p-4">Generating moodboard…</div>;
  if (error) return <div className="p-4 text-error">Error: {error}</div>;
  if (!data) return <div className="p-4">No data.</div>;

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Moodboard Tags & Prompts</h1>
      <div>
        <h2 className="font-semibold mb-1">Tags</h2>
        <div className="flex flex-wrap gap-2">
          {data.tags.map((tag, idx) => (
            <div key={idx} className="flex items-center bg-accent-primary text-bg-default rounded-full px-3 py-1 text-xs">
              <span>{tag}</span>
              <button
                onClick={() => copyTag(tag)}
                className="ml-1 text-xs text-bg-default hover:text-bg-default/80"
                aria-label="Copy tag"
              >
                ⧉
              </button>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2 className="font-semibold mb-1">Prompts</h2>
        <button
          onClick={copyAllPrompts}
          className="neon-hover px-2 py-1 rounded bg-accent-secondary text-bg-default text-xs mb-2"
        >
          Copy All
        </button>
        <ul className="list-disc list-inside space-y-1 text-sm">
          {data.prompts.map((p, idx) => (
            <li key={idx}>{p}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}