"use client";

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { apiFetch } from '../../../lib/api';
import { useNotifications } from '../../../context/NotificationsContext';

interface ThemeItem {
  name: string;
  frequency: number;
  scenes: string[];
}

interface ThemesResponse {
  themes: ThemeItem[];
  essay: string;
}

export default function ThemesPage() {
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [essay, setEssay] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const { notify } = useNotifications();

  useEffect(() => {
    let mounted = true;
    apiFetch<ThemesResponse>('/creative/themes')
      .then((res) => {
        if (!mounted) return;
        setThemes(res.themes || []);
        setEssay(res.essay || '');
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Failed to load themes', err.requestId);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleBarClick = (data: any, index: number) => {
    const item = themes[index];
    setSelected(item?.name || null);
  };

  const copyEssay = () => {
    navigator.clipboard.writeText(essay);
    notify('success', 'Essay copied to clipboard');
  };

  if (loading) {
    return <div className="p-4">Loading themes…</div>;
  }
  if (error) {
    return <div className="p-4 text-error">Error: {error}</div>;
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Themes Overview</h1>
      {themes.length === 0 ? (
        <p className="text-sm text-text-muted">No themes detected.</p>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={themes} onClick={handleBarClick} margin={{ top: 20, right: 20, bottom: 40, left: 20 }}>
              <XAxis dataKey="name" angle={-20} textAnchor="end" height={60} tick={{ fill: '#A0A3B1' }} />
              <YAxis tick={{ fill: '#A0A3B1' }} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const item = payload[0].payload as ThemeItem;
                  return (
                    <div className="p-2 bg-bg-panel rounded text-sm">
                      <div className="font-semibold">{item.name}</div>
                      <div className="">Frequency: {item.frequency}</div>
                      <div className="mt-1 text-xs text-accent-secondary">Scenes: {item.scenes.join(', ')}</div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="frequency" fill="#8A2BE2" />
            </BarChart>
          </ResponsiveContainer>
          <p className="text-xs text-text-muted mt-2">Click a bar to see scenes for that theme.</p>
        </div>
      )}
      {selected && (
        <div className="p-4 glass rounded">
          <h2 className="font-semibold mb-1">Theme: {selected}</h2>
          <p className="text-sm">Scenes: {themes.find((t) => t.name === selected)?.scenes.join(', ') || ''}</p>
        </div>
      )}
      <div className="glass rounded p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="font-semibold">Theme Essay</h2>
          <button
            onClick={copyEssay}
            className="neon-hover px-2 py-1 text-sm rounded bg-accent-primary text-bg-default"
          >
            Copy Essay
          </button>
        </div>
        <div className="max-h-64 overflow-y-auto whitespace-pre-wrap text-sm">
          {essay}
        </div>
      </div>
    </div>
  );
}