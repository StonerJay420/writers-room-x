"use client";

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { useNotifications } from '../../../context/NotificationsContext';

interface DebateMessage {
  agent: string;
  text: string;
  ts?: string;
}

/**
 * Debate transcript viewer for a scene.  Fetches the transcript from
 * the API and renders a scrollable list of messages.  Users can
 * filter by agent and export the conversation as a plain text file.
 * The list auto‑scrolls to the newest message unless the user is
 * hovering over it, in which case auto‑scrolling pauses.
 */
export default function DebatePage() {
  const params = useParams<{ id: string }>();
  const sceneId = params.id;
  const [messages, setMessages] = useState<DebateMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [paused, setPaused] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const { notify } = useNotifications();

  useEffect(() => {
    async function fetchDebate() {
      setLoading(true);
      try {
        const res = await apiFetch<{ messages: DebateMessage[] }>(`/passes/debate/${sceneId}`);
        setMessages(res.messages || []);
      } catch (err: any) {
        setError('Unable to load debate transcript');
        notify('error', err.message || 'Unable to load debate transcript', err.requestId);
      } finally {
        setLoading(false);
      }
    }
    fetchDebate();
  }, [sceneId]);

  // Auto‑scroll to bottom when new messages arrive and not paused
  useEffect(() => {
    if (!paused && listRef.current) {
      const el = listRef.current;
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, paused]);

  function roleColor(agent: string): string {
    const key = agent.toLowerCase();
    if (key.includes('lore')) return 'text-cyan-300';
    if (key.includes('grim')) return 'text-violet-300';
    if (key.includes('dialogue')) return 'text-green-300';
    if (key.includes('red')) return 'text-red-400';
    return 'text-gray-300';
  }

  function handleExport() {
    const lines = messages
      .map((m) => `[${m.agent}] ${m.text}`)
      .join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sceneId}_debate.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const filteredMessages =
    filter === 'all'
      ? messages
      : messages.filter((m) => m.agent.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div>
      {loading ? (
        <p className="text-gray-400">Loading debate transcript…</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label htmlFor="agent-filter" className="text-sm text-gray-300">
              Filter by agent:
            </label>
            <select
              id="agent-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-gray-800 border border-gray-600 text-sm text-gray-100 rounded px-2 py-1"
            >
              <option value="all">All</option>
              <option value="lore">Lore</option>
              <option value="grim">Grim</option>
              <option value="dialogue">Dialogue</option>
              <option value="red">Red-Team</option>
              <option value="supervisor">Supervisor</option>
            </select>
            <button
              onClick={handleExport}
              className="ml-auto px-3 py-1.5 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700"
            >
              Export Transcript
            </button>
          </div>
          <div
            ref={listRef}
            className="h-96 overflow-y-auto space-y-2 bg-gray-800 p-4 rounded"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {filteredMessages.map((msg, idx) => (
              <div key={idx} className="text-sm">
                <span className={`font-semibold ${roleColor(msg.agent)}`}>{msg.agent}:</span>{' '}
                <span className="text-gray-200">{msg.text}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}