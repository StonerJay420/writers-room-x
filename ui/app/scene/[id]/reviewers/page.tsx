"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { useNotifications } from '../../../context/NotificationsContext';

interface ReviewerNote {
  persona: string;
  critique: string;
  grade: string;
}

/**
 * Card component for a single reviewer persona.  Uses internal state
 * to toggle the visibility of the critique text.  A copy button
 * allows the user to copy the full critique to the clipboard.  A
 * colored badge indicates the grade.
 */
function ReviewerCard({ note }: { note: ReviewerNote }) {
  const [open, setOpen] = useState(false);
  // Map letter grades to color classes
  function gradeColor(grade: string): string {
    const upper = (grade || '').toUpperCase();
    if (upper === 'A') return 'bg-green-600';
    if (upper === 'B') return 'bg-yellow-600';
    if (upper === 'C') return 'bg-orange-600';
    return 'bg-red-600';
  }
  async function copyCritique(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      // ignore copy errors silently
    }
  }
  return (
    <div className="border border-gray-700 rounded p-4 bg-gray-800">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-indigo-300">
            {note.persona || 'Reviewer'}
          </h3>
          <span
            className={`inline-block px-2 py-1 rounded text-xs font-semibold text-white ${gradeColor(
              note.grade || 'C'
            )}`}
            aria-label={`Grade: ${note.grade}`}
          >
            {note.grade || '—'}
          </span>
        </div>
        <button
          onClick={() => copyCritique(note.critique)}
          className="ml-4 text-sm text-indigo-400 hover:text-indigo-200"
          aria-label="Copy critique"
        >
          Copy
        </button>
      </div>
      <button
        onClick={() => setOpen(!open)}
        className="mt-2 text-sm text-indigo-400 hover:text-indigo-200 focus:outline-none"
        aria-expanded={open}
        aria-controls={`critique-${note.persona}`}
      >
        {open ? 'Hide critique' : 'Show critique'}
      </button>
      {open && (
        <p
          id={`critique-${note.persona}`}
          className="mt-2 text-sm whitespace-pre-line text-gray-300"
        >
          {note.critique || 'No critique provided.'}
        </p>
      )}
    </div>
  );
}

/**
 * Page to display reviewer persona critiques for a scene.
 *
 * The component attempts to fetch reviewer data from the backend.
 * If no notes are available, an empty state message is shown.  Each
 * reviewer is rendered as a collapsible card with a color-coded grade
 * badge and a copy-to-clipboard button.  Grades are mapped to
 * standard colors for quick at‑a‑glance interpretation.
 */
export default function ReviewersPage() {
  const params = useParams<{ id: string }>();
  const sceneId = params.id;
  const [reviewers, setReviewers] = useState<ReviewerNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useNotifications();

  useEffect(() => {
    async function fetchReviewers() {
      try {
        const res = await apiFetch<any>(`/passes/run`, {
          method: 'POST',
          body: JSON.stringify({ scene_id: sceneId, agents: [], edge_intensity: 0 }),
        });
        const notes = (res.reviewers as ReviewerNote[]) ?? [];
        setReviewers(notes);
      } catch (err: any) {
        setError('Unable to load reviewer notes');
        notify('error', err.message || 'Unable to load reviewer notes', err.requestId);
      } finally {
        setLoading(false);
      }
    }
    fetchReviewers();
  }, [sceneId]);

  return (
    <div>
      {loading ? (
        <p className="text-gray-400">Loading reviewer notes…</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : reviewers.length === 0 ? (
        <p className="text-gray-400">No reviewer notes available for this scene.</p>
      ) : (
        <div className="space-y-4">
          {reviewers.map((rev, idx) => (
            <ReviewerCard key={idx} note={rev} />
          ))}
        </div>
      )}
    </div>
  );
}