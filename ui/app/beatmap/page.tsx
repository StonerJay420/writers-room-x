"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { apiFetch } from '../../lib/api';
import { useNotifications } from '../../context/NotificationsContext';

interface BeatmapEntry {
  scene_id: string;
  chapter: number;
  percent: number;
  markers: string[];
}

export default function BeatmapPage() {
  const [data, setData] = useState<BeatmapEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useNotifications();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<{ scenes: BeatmapEntry[] }>('/reports/beatmap')
      .then((res) => {
        if (!mounted) return;
        setData(res.scenes);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message);
        notify('error', err.message || 'Unable to load beatmap', err.requestId);
        setLoading(false);
      });
    return () => {
        mounted = false;
    };
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const SCROLL_STEP = 50;
    if (e.key === 'ArrowLeft') {
      container.scrollLeft -= SCROLL_STEP;
    } else if (e.key === 'ArrowRight') {
      container.scrollLeft += SCROLL_STEP;
    }
  }, []);

  if (loading) {
    return <div className="p-4">Loading beatmap…</div>;
  }
  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }
  // Prepare chart data: assign sequential y positions to spread points vertically
  const chartData = data.map((item, idx) => ({
    ...item,
    pos: (idx % 2) + 1, // alternate two rows for readability
  }));
  const tooltipFormatter = (_: any, __: any, props: any) => {
    const { payload } = props;
    if (!payload || !payload[0]) return null;
    const { scene_id, percent, markers } = payload[0].payload;
    return (
      <div className="p-2">
        <div className="font-semibold">{scene_id}</div>
        <div className="text-sm">{percent.toFixed(2)}%</div>
        {markers && markers.length > 0 && (
          <div className="mt-1 text-xs text-cyan-300">Markers: {markers.join(', ')}</div>
        )}
      </div>
    );
  };
  return (
    <div className="p-4" onKeyDown={onKeyDown} tabIndex={0} ref={containerRef} style={{ overflowX: 'auto' }}>
      <h1 className="text-2xl font-bold mb-4">Beatmap Timeline</h1>
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <XAxis type="number" dataKey="percent" domain={[0, 100]} tickFormatter={(p) => `${p}%`} />
          <YAxis type="number" dataKey="pos" hide />
          {/* Highlight reversal window 8–11% */}
          <ReferenceArea x1={8} x2={11} y1={0} y2={3} fill="rgba(0,255,255,0.1)" />
          {/* Vertical line at 50% */}
          <ReferenceLine x={50} stroke="#8A2BE2" strokeDasharray="3 3" />
          <Scatter name="Scenes" data={chartData} fill="#00FFFF">
          </Scatter>
          <Tooltip content={tooltipFormatter} />
        </ScatterChart>
      </ResponsiveContainer>
      <p className="mt-2 text-sm text-text-muted">Use left/right arrow keys to scroll timeline.</p>
    </div>
  );
}