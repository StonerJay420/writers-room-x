"use client";

import { useState, useEffect } from 'react';
import { apiFetch } from '../../../lib/api';
import { useNotifications } from '../../../context/NotificationsContext';

interface AltVariant {
  id: string;
  label: string;
  synopsis: string;
  sample?: string;
}

interface AltEndingsResponse {
  variants: AltVariant[];
}

export default function AltEndingsPage() {
  const [variants, setVariants] = useState<AltVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useNotifications();

  // Track expanded samples per variant
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch<AltEndingsResponse>('/creative/alt_endings', {
      method: 'POST',
      body: JSON.stringify({ num_variants: 3, include_samples: true }),
    })
      .then((res) => {
        if (!mounted) return;
        setVariants(res.variants || []);
        // initialise expanded state
        const exp: Record<string, boolean> = {};
        res.variants.forEach((v) => { exp[v.id] = false; });
        setExpanded(exp);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Failed to generate alternative endings', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadMd = (variant: AltVariant) => {
    const content = `# ${variant.label}\n\n${variant.synopsis}\n\n${variant.sample || ''}`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${variant.id}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="p-4">Generating alternative endings…</div>;
  }
  if (error) {
    return <div className="p-4 text-error">Error: {error}</div>;
  }
  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold mb-2">Alternative Endings</h1>
      {variants.length === 0 && <p className="text-sm text-text-muted">No endings generated.</p>}
      {variants.map((variant) => (
        <div
          key={variant.id}
          className="glass rounded-lg p-4 border border-accent-secondary hover:shadow-md transition-shadow"
        >
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-semibold mb-1">{variant.label}</h2>
              <div className="text-sm max-h-32 overflow-y-auto pr-2 whitespace-pre-wrap text-text-primary">
                {variant.synopsis}
              </div>
            </div>
            <div className="flex flex-col items-end ml-4 space-y-2">
              <button
                className="neon-hover px-3 py-1 rounded bg-accent-secondary text-bg-default text-sm"
                onClick={() => toggleExpand(variant.id)}
              >
                {expanded[variant.id] ? 'Hide Sample' : 'Show Sample'}
              </button>
              <button
                className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default text-sm"
                onClick={() => downloadMd(variant)}
              >
                Download .md
              </button>
            </div>
          </div>
          {expanded[variant.id] && variant.sample && (
            <div className="mt-3 text-sm text-text-primary whitespace-pre-wrap">
              {variant.sample}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}