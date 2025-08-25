"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { NeonButton } from '../../../components/ui/Motion';
import { useNotifications } from '../../../context/NotificationsContext';

interface CharacterResponse {
  id: string;
  name: string;
  tags: string[];
  preferred: string[];
  banned: string[];
  edge_intensity: number;
  updated_at: string | null;
}

/**
 * Character settings page.  Allows editing of voice tags, preferred
 * words, banned words and the character's edge intensity override.
 * Input lists are implemented as chip fields with simple add/remove
 * functionality.  Changes are optimistically saved to the server when
 * the user clicks the Save button.  Validation prevents overlap
 * between preferred and banned lists.
 */
export default function CharacterSettingsPage() {
  const params = useParams<{ id: string }>();
  const charId = params.id;
  const [character, setCharacter] = useState<CharacterResponse | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [preferred, setPreferred] = useState<string[]>([]);
  const [banned, setBanned] = useState<string[]>([]);
  const [edge, setEdge] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  // Temporary input values for chip fields
  const [tagInput, setTagInput] = useState('');
  const [prefInput, setPrefInput] = useState('');
  const [banInput, setBanInput] = useState('');

  const { notify } = useNotifications();
  const readOnly = process.env.NEXT_PUBLIC_READONLY === 'true';

  useEffect(() => {
    async function fetchChar() {
      setLoading(true);
      try {
        const res = await apiFetch<CharacterResponse>(`/characters/${charId}`);
        setCharacter(res);
        setTags(res.tags || []);
        setPreferred(res.preferred || []);
        setBanned(res.banned || []);
        setEdge(res.edge_intensity || 0);
        setUpdatedAt(res.updated_at || null);
      } catch (err: any) {
        setError('Character not found');
      } finally {
        setLoading(false);
      }
    }
    fetchChar();
  }, [charId]);

  // Handlers to add chip values on Enter or comma
  function handleChipKey(e: React.KeyboardEvent<HTMLInputElement>, list: 'tags' | 'preferred' | 'banned') {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const value = (e.currentTarget.value || '').trim();
      if (!value) return;
      if (list === 'tags') {
        if (!tags.includes(value)) setTags([...tags, value]);
        setTagInput('');
      } else if (list === 'preferred') {
        if (!preferred.includes(value)) setPreferred([...preferred, value]);
        setPrefInput('');
      } else {
        if (!banned.includes(value)) setBanned([...banned, value]);
        setBanInput('');
      }
    }
  }

  // Removal handlers
  function removeChip(list: 'tags' | 'preferred' | 'banned', index: number) {
    if (list === 'tags') {
      setTags(tags.filter((_, i) => i !== index));
    } else if (list === 'preferred') {
      setPreferred(preferred.filter((_, i) => i !== index));
    } else {
      setBanned(banned.filter((_, i) => i !== index));
    }
  }

  const overlap = preferred.some((p) => banned.includes(p));

  async function handleSave() {
    if (overlap) return;
    if (readOnly) {
      notify('warning', 'Read‑Only mode: saving changes is disabled.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        tags,
        preferred,
        banned,
        edge_intensity: edge,
      };
      const res = await apiFetch<any>(`/characters/${charId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setUpdatedAt(res.updated_at || new Date().toISOString());
      notify('success', 'Character settings saved.');
    } catch (err: any) {
      setError('Failed to save changes');
      notify('error', err.message || 'Failed to save changes', err.requestId);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4">
      {loading ? (
        <p className="text-gray-400">Loading character…</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : !character ? (
        <p className="text-gray-400">Character not found.</p>
      ) : (
        <div className="space-y-6">
          <h1 className="text-xl font-semibold text-indigo-300">
            Character Settings – {character.name}
          </h1>
          {/* Tags input */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Voice Tags
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="flex items-center bg-gray-700 text-gray-200 px-2 py-1 rounded text-xs"
                >
                  {tag}
                  <button
                    className="ml-1 text-gray-400 hover:text-red-400 focus:outline-none"
                    onClick={() => removeChip('tags', idx)}
                    aria-label={`Remove tag ${tag}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => handleChipKey(e, 'tags')}
                placeholder="Add tag"
                className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-gray-200 w-24"
              />
            </div>
          </div>
          {/* Preferred words */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Preferred Words
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {preferred.map((word, idx) => (
                <span
                  key={idx}
                  className="flex items-center bg-gray-700 text-gray-200 px-2 py-1 rounded text-xs"
                >
                  {word}
                  <button
                    className="ml-1 text-gray-400 hover:text-red-400 focus:outline-none"
                    onClick={() => removeChip('preferred', idx)}
                    aria-label={`Remove preferred word ${word}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={prefInput}
                onChange={(e) => setPrefInput(e.target.value)}
                onKeyDown={(e) => handleChipKey(e, 'preferred')}
                placeholder="Add preferred"
                className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-gray-200 w-32"
              />
            </div>
          </div>
          {/* Banned words */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Banned Words
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {banned.map((word, idx) => (
                <span
                  key={idx}
                  className="flex items-center bg-gray-700 text-gray-200 px-2 py-1 rounded text-xs"
                >
                  {word}
                  <button
                    className="ml-1 text-gray-400 hover:text-red-400 focus:outline-none"
                    onClick={() => removeChip('banned', idx)}
                    aria-label={`Remove banned word ${word}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={banInput}
                onChange={(e) => setBanInput(e.target.value)}
                onKeyDown={(e) => handleChipKey(e, 'banned')}
                placeholder="Add banned"
                className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-gray-200 w-32"
              />
            </div>
          </div>
          {overlap && (
            <p className="text-red-400 text-sm">
              Preferred and banned lists must not overlap.
            </p>
          )}
          {/* Edge slider */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Edge Intensity ({edge})
            </label>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={edge}
              onChange={(e) => setEdge(Number(e.target.value))}
              className="w-full"
            />
          </div>
          {/* Save button and last updated */}
          <div className="flex items-center space-x-3">
            <NeonButton
              onClick={handleSave}
              disabled={saving || overlap || readOnly}
              className={`px-4 py-2 rounded text-white text-sm ${saving || overlap || readOnly ? 'bg-gray-600 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
            >
              {saving ? 'Saving…' : readOnly ? 'Save (Read‑Only)' : 'Save Changes'}
            </NeonButton>
            {updatedAt && (
              <span className="text-xs text-gray-400">
                Last updated: {new Date(updatedAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}