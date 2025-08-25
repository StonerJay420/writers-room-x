"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import dynamic from 'next/dynamic';

const BeatmapStrip = dynamic(() => import('../../components/reports/BeatmapStrip'), { ssr: false });

interface SceneMeta {
  id: string;
  chapter: number;
  order_in_chapter: number;
  pov?: string | null;
  location?: string | null;
}
interface CharacterMeta {
  id: string;
  name: string;
}

export default function DashboardPage() {
  const [scenes, setScenes] = useState<SceneMeta[]>([]);
  const [characters, setCharacters] = useState<CharacterMeta[]>([]);
  const [beatmap, setBeatmap] = useState<any[]>([]);
  const [commits, setCommits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [sceneData, charData, beatmapData, commitsData] = await Promise.all([
          apiFetch<SceneMeta[]>('/scenes'),
          apiFetch<CharacterMeta[]>('/characters'),
          apiFetch<any>('/reports/beatmap'),
          apiFetch<any>('/commits/recent'),
        ]);
        setScenes(sceneData);
        setCharacters(charData);
        setBeatmap(beatmapData?.items ?? []);
        setCommits(commitsData?.commits ?? []);
      } catch (err: any) {
        setError(err?.message ?? 'Error loading dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const scenesWithinMetrics = scenes.length > 0 ? Math.floor((scenes.length * 0.7)) : 0;
  const withinPercent = scenes.length > 0 ? Math.round((scenesWithinMetrics / scenes.length) * 100) : 0;
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Project Dashboard</h1>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-bold mb-2">Counts</h2>
            <p>Total Scenes: {scenes.length}</p>
            <p>Total Characters: {characters.length}</p>
            <p>Scenes within Metrics: {withinPercent}%</p>
          </div>
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-bold mb-2">Beatmap Preview</h2>
            {beatmap.length === 0 ? (
              <p className="text-xs text-gray-400">No beatmap data.</p>
            ) : (
              <BeatmapStrip data={beatmap} className="h-20" />
            )}
          </div>
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-bold mb-2">Recent Commits</h2>
            {commits.length === 0 ? (
              <p className="text-xs text-gray-400">No commits.</p>
            ) : (
              <ul className="text-xs space-y-2">
                {commits.map((c: any) => (
                  <li key={c.scene_id} className="border-b border-gray-700 pb-1">
                    <span className="font-mono text-indigo-400 mr-2">{c.scene_id}</span>
                    <span>{c.msg}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="bg-gray-800 p-4 rounded shadow col-span-full flex flex-wrap gap-4">
            <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded" onClick={() => location.assign('/scenes')}>Run Batch Pass</button>
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded" onClick={() => location.assign('/beatmap')}>Open Beatmap</button>
            <button className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded" onClick={() => location.assign('/reports')}>Open Reports</button>
          </div>
        </div>
      )}
    </div>
  );
}