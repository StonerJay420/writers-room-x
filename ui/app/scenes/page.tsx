"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';

interface SceneMeta {
  id: string;
  chapter: number;
  pov?: string | null;
  location?: string | null;
}

export default function ScenesPage() {
  const [scenes, setScenes] = useState<SceneMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const router = useRouter();
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await apiFetch<SceneMeta[]>('/scenes');
        setScenes(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const runBatch = async () => {
    if (selected.size === 0) return;
    const sceneIds = Array.from(selected);
    try {
      const resp = await apiFetch<{ job_id: string }>('/passes/run_batch', {
        method: 'POST',
        body: JSON.stringify({ scene_ids: sceneIds, agents: ['lore_archivist'], edge_intensity: 1 }),
      });
      router.push(`/batch/${resp.job_id}`);
    } catch (err: any) {
      alert(err?.message ?? 'Error running batch');
    }
  };

  return (
    <main className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Scenes</h1>
        <button
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded"
          onClick={() => {
            setBatchMode(!batchMode);
            setSelected(new Set());
          }}
        >
          {batchMode ? 'Cancel Batch' : 'Batch Pass'}
        </button>
      </div>
      {loading ? (
        <p>Loading scenes...</p>
      ) : scenes.length === 0 ? (
        <p>No scenes indexed.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              {batchMode && <th className="w-8" />}
              <th className="text-left">Scene ID</th>
              <th className="text-left">Chapter</th>
              <th className="text-left">POV</th>
              <th className="text-left">Location</th>
            </tr>
          </thead>
          <tbody>
            {scenes.map((scene) => (
              <tr key={scene.id} className="border-b border-gray-700">
                {batchMode && (
                  <td className="py-2">
                    <input
                      type="checkbox"
                      checked={selected.has(scene.id)}
                      onChange={() => toggleSelect(scene.id)}
                    />
                  </td>
                )}
                <td className="py-2">
                  <Link href={`/scene/${scene.id}`} className="text-indigo-300 hover:underline">
                    {scene.id}
                  </Link>
                </td>
                <td>{scene.chapter}</td>
                <td>{scene.pov || '-'}</td>
                <td>{scene.location || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {batchMode && selected.size > 0 && (
        <div className="mt-4 flex justify-end">
          <button
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
            onClick={runBatch}
          >
            Run Batch Pass ({selected.size})
          </button>
        </div>
      )}
    </main>
  );
}