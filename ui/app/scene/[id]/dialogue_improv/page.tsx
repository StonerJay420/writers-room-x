"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';

interface ImprovLine {
  line_id: string;
  speaker: string;
  options: string[];
}

interface ImprovResponse {
  lines: ImprovLine[];
}

interface CharacterItem {
  id: string;
  name: string;
}

export default function DialogueImprovPage({ params }: { params: { id: string } }) {
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [startLine, setStartLine] = useState<number | ''>('');
  const [endLine, setEndLine] = useState<number | ''>('');
  const [data, setData] = useState<ImprovLine[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Track chosen option for each line
  const [choices, setChoices] = useState<Record<string, string>>({});

  useEffect(() => {
    apiFetch<CharacterItem[]>('/characters')
      .then((res) => {
        setCharacters(res);
      })
      .catch((err: any) => {
        notify('error', err.message || 'Failed to load characters', err.requestId);
      });
  }, [notify]);

  const runImprov = () => {
    if (selectedChars.length === 0) {
      notify('warning', 'Select at least one character');
      return;
    }
    setLoading(true);
    setError(null);
    const line_range =
      startLine !== '' && endLine !== ''
        ? { start: Number(startLine), end: Number(endLine) }
        : undefined;
    apiFetch<ImprovResponse>('/creative/dialogue_improv', {
      method: 'POST',
      body: JSON.stringify({ scene_id: sceneId, line_range, character_ids: selectedChars }),
    })
      .then((res) => {
        setData(res.lines || []);
        // Reset choices
        const init: Record<string, string> = {};
        res.lines.forEach((ln) => {
          init[ln.line_id] = ln.options[0] || '';
        });
        setChoices(init);
        notify('success', 'Dialogue improv generated');
      })
      .catch((err: any) => {
        setError(err.message);
        notify('error', err.message || 'Failed to generate improv', err.requestId);
      })
      .finally(() => setLoading(false));
  };

  const handleChoiceChange = (lineId: string, option: string) => {
    setChoices((prev) => ({ ...prev, [lineId]: option }));
  };

  const exportPath = () => {
    if (!data) return;
    const content = data
      .map((ln) => `${ln.speaker}: ${choices[ln.line_id] || ln.options[0]}`)
      .join('\n');
    const filename = `${sceneId}_dialogue_improv.md`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('success', 'Dialogue path exported');
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Dialogue Improv Sandbox</h1>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-sm mb-1" htmlFor="start">Start Line</label>
          <input
            id="start"
            type="number"
            min={0}
            value={startLine}
            onChange={(e) => setStartLine(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
            className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary w-24"
          />
        </div>
        <div>
          <label className="block text-sm mb-1" htmlFor="end">End Line</label>
          <input
            id="end"
            type="number"
            min={0}
            value={endLine}
            onChange={(e) => setEndLine(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
            className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary w-24"
          />
        </div>
        <div>
          <label className="block text-sm mb-1" htmlFor="chars">Characters</label>
          <select
            id="chars"
            multiple
            value={selectedChars}
            onChange={(e) => {
              const options = Array.from(e.target.selectedOptions).map((o) => o.value);
              setSelectedChars(options);
            }}
            className="bg-bg-panel border border-bg-panel rounded px-2 py-1 text-text-primary h-24"
          >
            {characters.map((char) => (
              <option key={char.id} value={char.id}>
                {char.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="neon-hover px-3 py-1 rounded bg-accent-primary text-bg-default"
          onClick={runImprov}
          disabled={loading}
        >
          {loading ? 'Generating…' : 'Generate'}
        </button>
        {data && (
          <button
            className="neon-hover px-3 py-1 rounded bg-accent-secondary text-bg-default"
            onClick={exportPath}
          >
            Export Path
          </button>
        )}
      </div>
      {error && <div className="text-error">Error: {error}</div>}
      {data && (
        <div className="space-y-3 mt-4">
          {data.map((ln) => (
            <div key={ln.line_id} className="glass rounded p-3">
              <div className="font-semibold text-sm mb-1">
                {ln.line_id} — {ln.speaker}
              </div>
              <div className="flex flex-wrap gap-2">
                {ln.options.map((opt) => (
                  <label key={opt} className="flex items-center space-x-1 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name={ln.line_id}
                      value={opt}
                      checked={choices[ln.line_id] === opt}
                      onChange={() => handleChoiceChange(ln.line_id, opt)}
                      className="text-accent-primary focus:ring-0"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}