"use client";

import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, ResponsiveContainer } from 'recharts';

interface MetricEntry {
  metric: string;
  actual: number;
  target: number;
}

/**
 * MetricsRadar renders a radar chart comparing actual metric values
 * against target values.  It expects an array of objects with
 * `metric`, `actual` and `target` keys.  Colors are chosen to
 * distinguish actual values (purple) from targets (green).
 */
export default function MetricsRadar({ data }: { data: MetricEntry[] }) {
  if (!data || data.length === 0) {
    return <p className="text-gray-400 text-sm">No metrics available.</p>;
  }
  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <RadarChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <PolarGrid stroke="rgba(255,255,255,0.1)" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
          <PolarRadiusAxis tick={{ fill: '#cbd5e1', fontSize: 10 }} angle={90} domain={[0, Math.max(...data.map((d) => Math.max(d.actual, d.target)))]} />
          <Radar name="Actual" dataKey="actual" stroke="#6366f1" fill="#6366f1" fillOpacity={0.6} />
          <Radar name="Target" dataKey="target" stroke="#10b981" fill="#10b981" fillOpacity={0.4} />
          <Legend wrapperStyle={{ color: '#cbd5e1' }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}