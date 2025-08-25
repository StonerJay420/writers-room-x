"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';
import { useRouter } from 'next/navigation';

interface ForeshadowItem {
  scene_id: string;
  line: number;
  hint: string;
}

interface SuggestionItem {
  scene_id: string;
  lines: string;
  hint: string;
}

interface ForeshadowResponse {
  foreshadows: ForeshadowItem[];
  insert_suggestions: SuggestionItem[];
}

export default function ForeshadowPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const router = useRouter();
  const [data, setData] = useState<ForeshadowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<ForeshadowResponse>('/creative/foreshadow', {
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
        notify('error', err.message || 'Failed to audit foreshadow', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [sceneId, notify]);

  const jumpTo = (sid: string, lines?: string | number) => {
    // Navigate to scene page with anchor; cannot highlight lines but include hash
    const hash = lines ? `#${lines}` : '';
    router.push(`/scene/${sid}${hash}`);
  };

  if (loading) return <div className="p-4">Analyzing foreshadow…</div>;
  if (error) return <div className="p-4 text-error">Error: {error}</div>;
  if (!data) return <div className="p-4">No data.</div>;

  const { foreshadows, insert_suggestions } = data;
  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Foreshadow Audit</h1>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="md:w-1/2">
          <h2 className="font-semibold">Existing Foreshadows</h2>
          {foreshadows && foreshadows.length > 0 ? (
            <div className="space-y-2">
              {foreshadows.map((f, idx) => (
                <div key={idx} className="glass rounded p-3 text-sm">
                  <div>
                    <span className="font-semibold">Scene {f.scene_id}</span> @ line {f.line}
                  </div>
                  <div className="mt-1 text-text-muted">{f.hint}</div>
                  <button
                    onClick={() => jumpTo(f.scene_id, f.line)}
                    className="text-xs text-accent-secondary underline mt-1"
                  >
                    Go to scene
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">No foreshadows detected.</p>
          )}
        </div>
        <div className="md:w-1/2">
          <h2 className="font-semibold">Insert Suggestions</h2>
          {insert_suggestions && insert_suggestions.length > 0 ? (
            <div className="space-y-2">
              {insert_suggestions.map((sug, idx) => (
                <div key={idx} className="glass rounded p-3 text-sm">
                  <div>
                    <span className="font-semibold">Scene {sug.scene_id}</span> @ {sug.lines}
                  </div>
                    <div className="mt-1 text-text-muted">{sug.hint}</div>
                    <button
                      onClick={() => jumpTo(sug.scene_id, sug.lines)}
                      className="text-xs text-accent-secondary underline mt-1"
                    >
                      Jump to scene
                    </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">No suggestions.</p>
          )}
        </div>
      </div>
    </div>
  );
}