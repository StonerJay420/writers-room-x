"use client";

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { NeonButton } from '../../../components/ui/Motion';
import { Popover } from '@headlessui/react';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { useNotifications } from '../../../context/NotificationsContext';
import DiffViewer from 'react-diff-viewer';

interface SceneData {
  meta: { id: string };
  text: string;
}

interface PassResult {
  variants: any;
  receipts: { source: string; lines: string }[];
  rationales: any;
}

/**
 * SceneReview encapsulates the client‑side interactive panel for a
 * single scene.  It runs a basic agent pass to obtain diff and
 * receipts, computes simple metrics, displays them in a side panel
 * with status indicators, lists canon receipts with popover previews,
 * and summarises the potential patch apply.  Users can download the
 * unified diff or apply it if no blocking issues are present.
 */
export default function SceneReview({ scene }: { scene: SceneData }) {
  const [passResult, setPassResult] = useState<PassResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { notify } = useNotifications();
  const sceneId = scene.meta.id;

  // Compare mode state: when enabled, renders two diff viewers side
  // by side (stacked vertically) for any two variants.  showChangedOnly
  // filters unchanged context lines.
  const [compareMode, setCompareMode] = useState(false);
  const [leftVariant, setLeftVariant] = useState('safe');
  const [rightVariant, setRightVariant] = useState('bold');
  const [showChangedOnly, setShowChangedOnly] = useState(false);

  // Determine if the UI is running in read‑only mode.  When true,
  // destructive operations like running passes or applying patches
  // will be disabled.
  const readOnly = process.env.NEXT_PUBLIC_READONLY === 'true';

  useEffect(() => {
    async function run() {
      // Skip running passes when the UI is in read‑only mode.  This
      // preserves the semantics that run pass is considered a
      // destructive operation in this environment.
      if (readOnly) {
        setLoading(false);
        setPassResult(null);
        return;
      }
      setLoading(true);
      notify('info', 'Running pass...');
      try {
        const res = await apiFetch<any>(`/passes/run`, {
          method: 'POST',
          body: JSON.stringify({ scene_id: sceneId, agents: ['lore_archivist', 'grim_editor', 'tone_metrics'], edge_intensity: 0 }),
        });
        setPassResult(res as PassResult);
        notify('success', 'Pass completed successfully.');
      } catch (err: any) {
        const requestId = err.requestId;
        notify('error', err.message || 'Failed to run pass', requestId);
        setError('Failed to run pass');
      } finally {
        setLoading(false);
      }
    }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId, readOnly]);

  // Compute diff and metrics
  const safeDiff: string = passResult?.variants?.safe?.diff || '';
  const diffLinesCount = safeDiff
    ? safeDiff.split('\n').filter((ln) => ln.startsWith('+') || ln.startsWith('-')).length
    : 0;
  const receipts = passResult?.receipts || [];
  const hasBlocking = false; // stub; would be derived from rationales
  // Metrics stub: generate pseudo values based on text length
  const wordCount = scene.text.split(/\s+/).length;
  const sentenceCount = Math.max(scene.text.split(/[.!?]/).length, 1);
  const flesch = Math.max(0, Math.min(100, 200 - wordCount / 5));
  const avgSentence = wordCount / sentenceCount;
  const dialoguePct = 0; // stub
  const activeVerbsPct = 0; // stub
  const tone = 'Neutral';
  // Determine status color based on thresholds
  function status(value: number, metric: 'flesch' | 'avg' | 'active' | 'dialogue'): string {
    if (metric === 'flesch') {
      if (value >= 70) return 'green';
      if (value >= 60) return 'yellow';
      return 'red';
    }
    if (metric === 'avg') {
      if (value <= 15) return 'green';
      if (value <= 20) return 'yellow';
      return 'red';
    }
    // other metrics stub
    return 'green';
  }
  function badgeColor(code: string): string {
    return code === 'green'
      ? 'bg-green-600'
      : code === 'yellow'
      ? 'bg-yellow-600'
      : 'bg-red-600';
  }

  function downloadDiff() {
    const blob = new Blob([safeDiff], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sceneId}_safe.diff`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Apply the safe variant patch.  If read‑only mode is enabled this
   * operation is blocked and a warning notification is shown.
   */
  async function applySafePatch() {
    if (readOnly) {
      notify('warning', 'Read‑Only mode: apply is disabled.');
      return;
    }
    try {
      await apiFetch(`/patches/apply`, {
        method: 'POST',
        body: JSON.stringify({ scene_id: sceneId, variant: 'safe', commit_message: 'Apply safe variant' }),
      });
      notify('success', 'Patch applied successfully.');
    } catch (err: any) {
      notify('error', err.message || 'Failed to apply patch', err.requestId);
    }
  }

  const applyDisabled = !safeDiff || hasBlocking;
  const applyReason = !safeDiff
    ? 'No diff to apply'
    : hasBlocking
    ? 'Blocking findings present'
    : '';

  // Extract available variant keys from the pass result for the compare UI
  const variantKeys = passResult ? Object.keys(passResult.variants || {}) : [];
  function getVariantDiff(name: string): string {
    return passResult?.variants?.[name]?.diff || '';
  }

  return (
    <div className="flex flex-col md:flex-row gap-4">
      <div className="md:w-2/3">
        <h2 className="text-lg font-semibold mb-2">Scene Text</h2>
        <pre className="bg-gray-800 p-4 rounded text-sm whitespace-pre-wrap overflow-x-auto">
          {scene.text}
        </pre>
      </div>
      <div className="md:w-1/3 space-y-4">
        <div className="bg-gray-900 p-4 rounded border border-gray-700">
          <h3 className="font-semibold mb-2">Metrics</h3>
          <ul className="space-y-1 text-sm">
            <li className="flex items-center justify-between">
              <span>Flesch</span>
              <span
                className={`px-2 py-1 rounded text-xs text-white ${badgeColor(status(flesch, 'flesch'))}`}
              >
                {flesch.toFixed(1)}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>Avg Sent Len</span>
              <span
                className={`px-2 py-1 rounded text-xs text-white ${badgeColor(status(avgSentence, 'avg'))}`}
              >
                {avgSentence.toFixed(1)}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>Active Verbs %</span>
              <span className="px-2 py-1 rounded text-xs text-white bg-gray-600">--</span>
            </li>
            <li className="flex items-center justify-between">
              <span>Dialogue %</span>
              <span className="px-2 py-1 rounded text-xs text-white bg-gray-600">--</span>
            </li>
            <li className="flex items-center justify-between">
              <span>Tone</span>
              <span className="px-2 py-1 rounded text-xs text-white bg-gray-600">{tone}</span>
            </li>
          </ul>
        </div>
        <div className="bg-gray-900 p-4 rounded border border-gray-700">
          <h3 className="font-semibold mb-2">Canon Receipts</h3>
          {receipts.length === 0 ? (
            <p className="text-gray-500 text-sm">None</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {receipts.map((r, idx) => (
                <li key={idx}>
                  <Popover className="relative inline-block">
                    <Popover.Button className="text-indigo-400 hover:underline focus:outline-none">
                      {r.source}:{' '}
                      {r.lines}
                    </Popover.Button>
                    <Popover.Panel className="absolute z-10 mt-1 w-64 bg-gray-800 border border-gray-600 p-2 rounded text-xs text-gray-200 shadow-lg">
                      <div>Snippet preview not available.</div>
                    </Popover.Panel>
                  </Popover>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-gray-900 p-4 rounded border border-gray-700 space-y-2">
          <h3 className="font-semibold">Apply Summary</h3>
          <p className="text-sm text-gray-300">Changed lines: {diffLinesCount}</p>
          <p className="text-sm text-gray-300">Receipts touched: {receipts.length}</p>
          <p className="text-sm text-gray-300">
            Blocking issues: {hasBlocking ? 'Yes' : 'No'}
          </p>
          <div className="flex space-x-2 mt-2">
            <NeonButton
              onClick={downloadDiff}
              className="px-3 py-1.5 rounded bg-gray-700 text-gray-200 hover:bg-gray-600 text-xs"
            >
              Download Diff
            </NeonButton>
            <NeonButton
              onClick={() => setConfirmOpen(true)}
              disabled={applyDisabled}
              className={`px-3 py-1.5 rounded text-xs ${applyDisabled ? 'bg-gray-600 cursor-not-allowed text-gray-400' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
              aria-label={applyReason}
            >
              Apply Patch
            </NeonButton>
          </div>
        </div>
      </div>
    </div>
      {/* Compare mode toggle and viewers */}
      <div className="mt-6 space-y-4">
        <label className="inline-flex items-center space-x-2">
          <input
            type="checkbox"
            checked={compareMode}
            onChange={(e) => setCompareMode(e.target.checked)}
            className="form-checkbox h-4 w-4 text-indigo-600"
          />
          <span className="text-sm">Compare Variants</span>
        </label>
        {compareMode && (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label>Left Variant:</label>
              <select
                value={leftVariant}
                onChange={(e) => setLeftVariant(e.target.value)}
                className="bg-gray-800 border border-gray-600 text-gray-200 rounded px-2 py-1 text-sm"
              >
                {variantKeys.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
              <label>Right Variant:</label>
              <select
                value={rightVariant}
                onChange={(e) => setRightVariant(e.target.value)}
                className="bg-gray-800 border border-gray-600 text-gray-200 rounded px-2 py-1 text-sm"
              >
                {variantKeys.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
              <label className="inline-flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={showChangedOnly}
                  onChange={(e) => setShowChangedOnly(e.target.checked)}
                  className="form-checkbox h-4 w-4 text-indigo-600"
                />
                <span>Show changed only</span>
              </label>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gray-900 p-2 rounded border border-gray-700 overflow-auto max-h-96">
                <DiffViewer
                  oldValue={scene.text}
                  newValue={getVariantDiff(leftVariant)}
                  splitView={true}
                  showDiffOnly={showChangedOnly}
                  hideLineNumbers={false}
                />
              </div>
              <div className="bg-gray-900 p-2 rounded border border-gray-700 overflow-auto max-h-96">
                <DiffViewer
                  oldValue={scene.text}
                  newValue={getVariantDiff(rightVariant)}
                  splitView={true}
                  showDiffOnly={showChangedOnly}
                  hideLineNumbers={false}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Confirmation dialog for applying the safe variant.  It is
          rendered outside of the main flex container so it floats
          over the rest of the UI. */}
      <ConfirmModal
        open={confirmOpen && !applyDisabled}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          applySafePatch();
        }}
        title="Confirm Apply Patch"
      >
        <p>Changed lines: {diffLinesCount}</p>
        <p>Estimated tokens changed: {diffLinesCount * 5}</p>
        <p>Receipts touched: {receipts.length}</p>
        {hasBlocking && <p className="text-red-400">Blocking issues present – cannot apply.</p>}
      </ConfirmModal>
    </div>
  );
}