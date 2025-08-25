import { notFound } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { GlitchText } from '../../components/ui/Motion';
import dynamic from 'next/dynamic';

// Lazy import client-side components
const VariantsShortcuts = dynamic(
  () => import('../../components/ui/VariantsShortcuts'),
  { ssr: false }
);
const SceneReview = dynamic(
  () => import('./SceneReview'),
  { ssr: false }
);

// Lazy import keyboard shortcuts to avoid server‑side use of browser APIs
const KeyboardShortcuts = dynamic(
  () => import('../../components/ui/KeyboardShortcuts'),
  { ssr: false }
);

// Dynamically import the TagEditor client component
const TagEditor = dynamic(() => import('../../components/scene/TagEditor'), { ssr: false });

interface ScenePageProps {
  params: { id: string };
}

async function fetchScene(id: string) {
  try {
    return await apiFetch<any>(`/scenes/${id}`);
  } catch (err) {
    return null;
  }
}

export default async function ScenePage({ params }: ScenePageProps) {
  const data = await fetchScene(params.id);
  if (!data) {
    notFound();
  }
  return (
    <main>
      <h1 className="text-xl font-semibold mb-1">Scene {data.meta.id}</h1>
      {/* Tag editor for scene tagging */}
      <TagEditor sceneId={data.meta.id} />
      {/* Example glitch text used as a loading placeholder for AI compilation */}
      <GlitchText text="Compiling Canon…" />
      {/* Render the interactive scene review panel */}
      <SceneReview scene={data} />
      {/* Register keyboard shortcuts for variant switching */}
      <VariantsShortcuts />
      {/* Additional keyboard shortcuts for go‑to, run pass etc. */}
      <KeyboardShortcuts />
    </main>
  );
}