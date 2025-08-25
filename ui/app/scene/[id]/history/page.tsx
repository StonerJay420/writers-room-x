"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../../lib/api';
import { useNotifications } from '../../../../context/NotificationsContext';
import ConfirmModal from '../../../../components/ui/ConfirmModal';

interface CommitEntry {
  sha: string;
  msg: string;
  date: string;
  author: string;
  diff_url: string;
}

export default function HistoryPage() {
  const params = useParams<{ id: string }>();
  const sceneId = params.id;
  const { notify } = useNotifications();
  const [commits, setCommits] = useState<CommitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [confirmSha, setConfirmSha] = useState<string | null>(null);

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true);
      try {
        const res = await apiFetch<{ commits: CommitEntry[] }>(`/scenes/${sceneId}/history`);
        setCommits(res.commits || []);
      } catch (err: any) {
        setError('Unable to load history');
        notify('error', err.message || 'Unable to load history', err.requestId);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [sceneId, notify]);

  async function handleRevert(sha: string) {
    try {
      await apiFetch(`/patches/revert`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: sceneId, commit_sha: sha }),
      });
      notify('success', `Reverted to ${sha.substring(0, 7)}`);
    } catch (err: any) {
      notify('error', err.message || 'Failed to revert', err.requestId);
    }
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-semibold text-indigo-300">Scene History</h1>
      {loading ? (
        <p className="text-gray-400">Loading history…</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : commits.length === 0 ? (
        <p className="text-gray-400">No history available.</p>
      ) : (
        <ul className="space-y-4">
          {commits.map((c) => (
            <li key={c.sha} className="bg-gray-900 border border-gray-700 p-4 rounded">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-sm text-indigo-300">{c.sha.substring(0, 7)}</p>
                  <p className="text-sm text-gray-200">{c.msg}</p>
                  <p className="text-xs text-gray-500">{new Date(c.date).toLocaleString()} by {c.author}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setExpanded((prev) => ({ ...prev, [c.sha]: !prev[c.sha] }))}
                    className="px-3 py-1 rounded bg-gray-700 text-gray-200 text-xs hover:bg-gray-600"
                  >
                    {expanded[c.sha] ? 'Hide Diff' : 'Show Diff'}
                  </button>
                  <button
                    onClick={() => setConfirmSha(c.sha)}
                    className="px-3 py-1 rounded bg-red-600 text-white text-xs hover:bg-red-700"
                  >
                    Revert to This
                  </button>
                </div>
              </div>
              {expanded[c.sha] && (
                <pre className="mt-2 bg-gray-800 p-2 rounded text-xs overflow-x-auto">
                  Diff preview unavailable.
                </pre>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* Confirmation modal for revert */}
      <ConfirmModal
        open={confirmSha !== null}
        onClose={() => setConfirmSha(null)}
        onConfirm={() => {
          if (confirmSha) handleRevert(confirmSha);
          setConfirmSha(null);
        }}
        title="Confirm Revert"
      >
        <p>
          This will revert the scene to commit {confirmSha?.substring(0, 7)}. A new
          commit will be created.
        </p>
      </ConfirmModal>
    </div>
  );
}