"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useNotifications } from '../context/NotificationsContext';
import dynamic from 'next/dynamic';

// Lazy load heavy chart components client‑side
const MetricsRadar = dynamic(() => import('../../components/reports/MetricsRadar'), { ssr: false });
const BeatmapStrip = dynamic(() => import('../../components/reports/BeatmapStrip'), { ssr: false });
const ReviewerMatrix = dynamic(() => import('../../components/reports/ReviewerMatrix'), { ssr: false });
import { NeonButton } from '../../components/ui/Motion';

interface BeatmapRes {
  scenes: { scene_id: string; percent: number; chapter: number }[];
}
interface ChapterReport {
  chapter: number;
  scenes: { id: string; metrics: any }[];
  metrics_aggregate: { flesch_avg: number; avg_sentence_len: number };
  dialogue_pct_avg: number;
  pacing_distribution: any;
  reviewer_summary: any;
  html: string;
}

export default function ReportsPage() {
  const [beatmap, setBeatmap] = useState<BeatmapRes | null>(null);
  const [chapterReport, setChapterReport] = useState<ChapterReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { notify } = useNotifications();

  useEffect(() => {
    async function fetchData() {
      try {
        const [beatmapRes, chapterRes] = await Promise.all([
          apiFetch<BeatmapRes>('/reports/beatmap'),
          apiFetch<ChapterReport>('/reports/chapter/1'),
        ]);
        setBeatmap(beatmapRes);
        setChapterReport(chapterRes);
      } catch (err) {
        const message = (err as any).message || 'Failed to load reports';
        setError(message);
        notify('error', message, (err as any).requestId);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Derive radar chart data
  const radarData = chapterReport
    ? [
        {
          metric: 'Flesch',
          actual: chapterReport.metrics_aggregate.flesch_avg,
          target: 70,
        },
        {
          metric: 'Avg Sent',
          actual: chapterReport.metrics_aggregate.avg_sentence_len,
          target: 15,
        },
        {
          metric: 'Dialogue %',
          actual: chapterReport.dialogue_pct_avg,
          target: 30,
        },
      ]
    : [];
  // Beatmap items for mini strip
  const beatmapItems = beatmap
    ? beatmap.scenes.map((s) => ({ id: s.scene_id, percent: s.percent }))
    : [];
  // Matrix data – stub persona names and empty grades
  const personaNames = ['Lore', 'Grim', 'Dialogue', 'Red'];
  const matrixScenes = chapterReport ? chapterReport.scenes.map((s) => s.id) : [];
  const grades: Record<string, Record<string, string>> = {};
  matrixScenes.forEach((sc) => {
    grades[sc] = {};
    personaNames.forEach((p) => {
      grades[sc][p] = '—';
    });
  });

  function handleExport() {
    if (!chapterReport) return;
    const blob = new Blob([chapterReport.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chapter_${chapterReport.chapter}_report.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('success', 'HTML report downloaded.');
  }

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-semibold text-indigo-300">Reports Dashboard</h1>
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-40 bg-gray-800 rounded" />
          <div className="h-10 bg-gray-800 rounded" />
          <div className="h-32 bg-gray-800 rounded" />
        </div>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <>
          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-1/2 bg-gray-900 p-4 rounded border border-gray-700">
              <h2 className="text-lg font-medium mb-2">Metrics vs Targets</h2>
              <MetricsRadar data={radarData} />
            </div>
            <div className="md:w-1/2 bg-gray-900 p-4 rounded border border-gray-700">
              <h2 className="text-lg font-medium mb-2">Beatmap Overview</h2>
              <BeatmapStrip items={beatmapItems} />
            </div>
          </div>
          <div className="bg-gray-900 p-4 rounded border border-gray-700">
            <h2 className="text-lg font-medium mb-2">Reviewer Grade Matrix</h2>
            <ReviewerMatrix scenes={matrixScenes} personas={personaNames} grades={grades} />
          </div>
          <div className="flex justify-end">
            <NeonButton
              onClick={handleExport}
              className="px-4 py-2 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700"
            >
              Export HTML
            </NeonButton>
          </div>
        </>
      )}
    </div>
  );
}