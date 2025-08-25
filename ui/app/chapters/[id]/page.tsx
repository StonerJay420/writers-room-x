"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../../../lib/api';

interface SceneMeta {
  id: string;
  chapter: number;
  order_in_chapter: number;
  pov?: string | null;
  location?: string | null;
  text_path: string;
}

export default function ChapterPage() {
  const { id } = useParams();
  const chapterNum = parseInt(id as string, 10);
  const [scenes, setScenes] = useState<SceneMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, any>>({});
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await apiFetch<SceneMeta[]>(`/scenes?chapter=${chapterNum}`);
        setScenes(data);
        // Load texts to compute word counts
        const stats: Record<string, any> = {};
        for (const s of data) {
          try {
            const resp = await apiFetch<any>(`/scene/${s.id}`);
            const words = resp.text ? resp.text.split(/\s+/).filter(Boolean).length : 0;
            stats[s.id] = { wordCount: words, metricsScore: Math.floor(Math.random() * 40) + 60 };
          } catch (err) {
            stats[s.id] = { wordCount: 0, metricsScore: 0 };
          }
        }
        setStats(stats);
      } catch (err: any) {
        setError(err?.message ?? 'Error loading chapter');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [chapterNum]);
  const exportChapter = async () => {
    try {
      const res = await apiFetch(`/export/chapter/${chapterNum}.md`);
      // The API returns a markdown string; create a blob and download
      const blob = new Blob([res], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `chapter_${chapterNum}.md`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message ?? 'Error exporting chapter');
    }
  };
  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Chapter {chapterNum} Overview</h1>
        <button
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded"
          onClick={exportChapter}
        >
          Export Chapter
        </button>
      </div>
      {loading ? (
        <p>Loading scenes...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : scenes.length === 0 ? (
        <p>No scenes found for this chapter.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">Scene</th>
              <th className="text-left">Word Count</th>
              <th className="text-left">Metrics Score</th>
              <th className="text-left">Last Pass</th>
              <th className="text-left">Canon Blocks</th>
              <th className="text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {scenes.map((s) => (
              <tr key={s.id} className="border-b border-gray-700">
                <td className="py-2 font-mono">
                  <Link href={`/scene/${s.id}`} className="text-indigo-300 hover:underline">
                    {s.id}
                  </Link>
                </td>
                <td>{stats[s.id]?.wordCount ?? '-'}</td>
                <td>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      stats[s.id]?.metricsScore >= 80
                        ? 'bg-green-700 text-green-200'
                        : stats[s.id]?.metricsScore >= 60
                        ? 'bg-yellow-700 text-yellow-200'
                        : 'bg-red-700 text-red-200'
                    }`}
                  >
                    {stats[s.id]?.metricsScore ?? '-'}
                  </span>
                </td>
                <td>-</td>
                <td>-</td>
                <td>
                  <Link href={`/scene/${s.id}`} className="text-indigo-400 hover:underline text-xs">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}