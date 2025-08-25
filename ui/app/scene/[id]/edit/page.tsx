"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../../lib/api';
import dynamic from 'next/dynamic';

const DiffViewer = dynamic(() => import('react-diff-viewer-continued'), { ssr: false });

export default function EditScenePage() {
  const { id } = useParams();
  const router = useRouter();
  const [original, setOriginal] = useState('');
  const [revised, setRevised] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiFetch<any>(`/scene/${id}`);
        setOriginal(data.text || '');
        setRevised(data.text || '');
      } catch (err: any) {
        setError(err?.message ?? 'Error loading scene');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const saveManual = async () => {
    setSaving(true);
    setError(null);
    try {
      const resp = await apiFetch<any>('/patches/manual', {
        method: 'POST',
        body: JSON.stringify({ scene_id: id, revised_text: revised, commit_message: `Manual edit: ${id}` }),
      });
      // After save, redirect back to scene page
      router.push(`/scene/${id}`);
    } catch (err: any) {
      setError(err?.message ?? 'Error saving');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <p className="p-4">Loading...</p>;
  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold mb-2">Edit Scene {id}</h1>
      {error && <p className="text-red-500">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-gray-700 p-2 rounded overflow-auto max-h-[70vh]">
          <DiffViewer
            oldValue={original}
            newValue={revised}
            splitView={true}
            disableWordDiff={false}
            showDiffOnly={false}
            styles={{
              variables: {
                lineNumberColor: '#888',
                diffViewerBackground: '#1F2937',
                addedBackground: '#063f24',
                removedBackground: '#4b1e1e',
              },
            }}
          />
        </div>
        <div className="flex flex-col">
          <textarea
            className="flex-1 bg-gray-800 border border-gray-700 rounded p-2 text-sm font-mono"
            value={revised}
            onChange={(e) => setRevised(e.target.value)}
            style={{ minHeight: '70vh' }}
          />
        </div>
      </div>
      <button
        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
        onClick={saveManual}
        disabled={saving}
      >
        {saving ? 'Saving...' : 'Save Manual Edit'}
      </button>
    </div>
  );
}