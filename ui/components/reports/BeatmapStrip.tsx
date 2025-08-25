"use client";

interface BeatmapItem {
  id: string;
  percent: number;
}

/**
 * BeatmapStrip renders a compact horizontal timeline showing the
 * placement of scenes within a chapter or the whole manuscript.
 * Each scene is represented as a small vertical tick positioned
 * according to its percent value (0–100).  Scenes with reversal
 * markers (8–11%) are highlighted with a violet color band behind
 * the ticks.  Use multiple strips side by side to represent
 * chapters.
 */
export default function BeatmapStrip({ items, className = '' }: { items: BeatmapItem[]; className?: string }) {
  return (
    <div className={`relative h-4 w-full bg-gray-700 rounded ${className}`}>
      {/* reversal band from 8–11% */}
      <div
        className="absolute top-0 h-full bg-purple-700 opacity-40"
        style={{ left: '8%', width: '3%' }}
      />
      {items.map((item) => (
        <div
          key={item.id}
          title={item.id}
          className="absolute h-full w-0.5 bg-indigo-400"
          style={{ left: `${item.percent}%` }}
        />
      ))}
    </div>
  );
}