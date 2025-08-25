"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';
import { useRouter } from 'next/navigation';

interface SymbolItem {
  item: string;
  meaning: string;
  linked_scenes?: string[];
  where?: string;
}

interface SymbolsResponse {
  symbols: SymbolItem[];
  suggestions: SymbolItem[];
}

export default function SymbolsPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const router = useRouter();
  const [data, setData] = useState<SymbolsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<SymbolsResponse>('/creative/symbols', {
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
        notify('error', err.message || 'Failed to map symbols', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [sceneId, notify]);

  const goToScene = (id: string) => {
    router.push(`/scene/${id}`);
  };

  if (loading) return <div className="p-4">Loading symbols…</div>;
  if (error) return <div className="p-4 text-error">Error: {error}</div>;
  if (!data) return <div className="p-4">No data.</div>;

  const { symbols, suggestions } = data;

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Symbolism Mapper</h1>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="md:w-1/2 space-y-2">
          <h2 className="font-semibold">Existing Symbols</h2>
          {symbols && symbols.length > 0 ? (
            symbols.map((sym, idx) => (
              <div key={idx} className="glass rounded p-3">
                <div className="font-semibold">{sym.item}</div>
                <div className="text-sm text-text-muted">{sym.meaning}</div>
                {sym.linked_scenes && sym.linked_scenes.length > 0 && (
                  <div className="mt-1 text-xs">
                    Linked scenes:{' '}
                    {sym.linked_scenes.map((sid, i) => (
                      <span
                        key={sid}
                        onClick={() => goToScene(sid)}
                        className="underline cursor-pointer text-accent-secondary hover:text-accent-primary mr-1"
                      >
                        {sid}
                        {i < sym.linked_scenes!.length - 1 ? ',' : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          ) : (
            <p className="text-sm text-text-muted">No symbols detected.</p>
          )}
        </div>
        <div className="md:w-1/2 space-y-2">
          <h2 className="font-semibold">Suggested Inserts</h2>
          {suggestions && suggestions.length > 0 ? (
            suggestions.map((sug, idx) => (
              <div key={idx} className="glass rounded p-3">
                <div className="font-semibold">{sug.item}</div>
                <div className="text-sm text-text-muted">{sug.meaning}</div>
                {sug.where && <div className="mt-1 text-xs">Where: {sug.where}</div>}
              </div>
            ))
          ) : (
            <p className="text-sm text-text-muted">No suggestions provided.</p>
          )}
        </div>
      </div>
    </div>
  );
}