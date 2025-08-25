"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

interface TagEditorProps {
  sceneId: string;
}

export default function TagEditor({ sceneId }: TagEditorProps) {
  const [tags, setTags] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const resp = await apiFetch<{ tags: string[] }>(`/scenes/${sceneId}/tags`);
        setTags(resp.tags);
      } catch (err: any) {
        setError(err?.message ?? 'Error loading tags');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sceneId]);
  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed || tags.includes(trimmed)) return;
    setTags([...tags, trimmed]);
  };
  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };
  const saveTags = async () => {
    setSaving(true);
    try {
      await apiFetch(`/scenes/${sceneId}/tags`, {
        method: 'POST',
        body: JSON.stringify({ tags }),
      });
    } catch (err: any) {
      setError(err?.message ?? 'Error saving tags');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="text-sm text-gray-500">Loading tags…</div>;
  return (
    <div className="mb-4">
      <h2 className="text-sm font-medium mb-1">Tags</h2>
      <div className="flex flex-wrap gap-2 mb-2">
        {tags.map((t) => (
          <span key={t} className="bg-indigo-700 text-xs px-2 py-1 rounded-full flex items-center space-x-1">
            <span>{t}</span>
            <button onClick={() => removeTag(t)} className="ml-1 text-red-300 hover:text-red-400">×</button>
          </span>
        ))}
      </div>
      <div className="flex space-x-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              addTag(input);
              setInput('');
            }
          }}
          placeholder="Add tag"
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm"
        />
        <button
          onClick={() => {
            addTag(input);
            setInput('');
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded text-sm"
        >
          Add
        </button>
      </div>
      <button
        onClick={saveTags}
        disabled={saving}
        className="mt-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
      >
        {saving ? 'Saving…' : 'Save Tags'}
      </button>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}