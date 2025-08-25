"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

interface SceneMeta { id: string; }

export default function ExportCenterPage() {
  const [scenes, setScenes] = useState<SceneMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiFetch<SceneMeta[]>('/scenes');
        setScenes(data);
      } catch (err: any) {
        setError(err?.message ?? 'Error loading scenes');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const exportDiffs = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) {
      alert('Select at least one scene');
      return;
    }
    try {
      const resp = await apiFetch('/export/diffs', {
        method: 'POST',
        body: JSON.stringify({ scene_ids: ids }),
      });
      // resp is blob? our apiFetch returns JSON by default; we need fetch manually with fetch API
      // Use fetch directly to get the binary
      const res = await fetch(`/export/diffs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene_ids: ids }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'diffs.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message ?? 'Error exporting diffs');
    }
  };
  const exportProject = async () => {
    try {
      const res = await fetch('/export/project.json');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'project.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message ?? 'Error exporting project');
    }
  };
  const exportReports = async () => {
    try {
      const res = await fetch('/export/reports.zip');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reports.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message ?? 'Error exporting reports');
    }
  };
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Export Center</h1>
      {loading ? (
        <p>Loading scenes...</p>
      ) : (
        <div className="space-y-6">
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-semibold mb-2">Export Diffs</h2>
            <p className="text-sm text-gray-400 mb-2">Select scenes to include in the ZIP.</p>
            <div className="max-h-40 overflow-auto border border-gray-700 p-2 rounded mb-2">
              {scenes.map((s) => (
                <label key={s.id} className="flex items-center space-x-2 text-sm block">
                  <input
                    type="checkbox"
                    checked={selected.has(s.id)}
                    onChange={() => toggle(s.id)}
                  />
                    <span className="font-mono">{s.id}</span>
                </label>
              ))}
            </div>
            <button
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded"
              onClick={exportDiffs}
            >
              Download Diffs
            </button>
          </div>
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-semibold mb-2">Export Project JSON</h2>
            <p className="text-sm text-gray-400 mb-2">Download a snapshot of all scenes, characters and settings.</p>
            <button
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded"
              onClick={exportProject}
            >
              Download Project JSON
            </button>
          </div>
          <div className="bg-gray-800 p-4 rounded shadow">
            <h2 className="text-lg font-semibold mb-2">Export Reports</h2>
            <p className="text-sm text-gray-400 mb-2">Download all HTML chapter reports as a ZIP.</p>
            <button
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded"
              onClick={exportReports}
            >
              Download Reports ZIP
            </button>
          </div>
        </div>
      )}
    </div>
  );
}