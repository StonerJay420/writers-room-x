"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';
import { GlitchText } from '../../../../components/ui/Motion';

interface ChaosResponse {
  wtf_moments: string[];
}

export default function ChaosPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [moments, setMoments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<ChaosResponse>('/creative/chaos', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId, n: 8 }),
    })
      .then((res) => {
        if (!mounted) return;
        setMoments(res.wtf_moments || []);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Failed to generate chaos', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [sceneId, notify]);

  const copyIdea = (idea: string) => {
    navigator.clipboard.writeText(idea);
    notify('success', 'Idea copied');
  };

  if (loading) return <div className="p-4">Summoning chaos…</div>;
  if (error) return <div className="p-4 text-error">Error: {error}</div>;

  return (
    <div className="p-4 space-y-4">
      <div className="bg-error/20 border-l-4 border-error p-3 rounded">
        <strong className="text-error">Warning:</strong> Experimental ideas. Not applied to manuscript.
      </div>
      <h1 className="text-2xl font-bold">WTF Ideas</h1>
      {moments.length === 0 ? (
        <p className="text-sm text-text-muted">No ideas generated.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {moments.map((idea, idx) => (
            <div
              key={idx}
              className="relative p-4 border border-error rounded bg-bg-panel overflow-hidden"
            >
              <div className="absolute inset-0 animate-pulse opacity-5 bg-error"></div>
              <GlitchText text={idea} />
              <button
                onClick={() => copyIdea(idea)}
                className="mt-2 neon-hover px-2 py-1 rounded bg-error text-bg-default text-xs"
              >
                Export as Prompt
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}