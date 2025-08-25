"use client";

interface ReviewerMatrixProps {
  scenes: string[];
  personas: string[];
  grades: Record<string, Record<string, string>>; // grades[sceneId][persona] = grade
}

/**
 * ReviewerMatrix renders a matrix table of reviewer grades.  The
 * table has scenes as rows and personas as columns.  Each cell
 * contains a letter grade or a dash if no grade is available.
 */
export default function ReviewerMatrix({ scenes, personas, grades }: ReviewerMatrixProps) {
  if (!scenes.length || !personas.length) {
    return <p className="text-gray-400 text-sm">No reviewer grades available.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs text-left text-gray-300">
        <thead>
          <tr>
            <th className="px-2 py-1 border-b border-gray-600">Scene</th>
            {personas.map((p) => (
              <th key={p} className="px-2 py-1 border-b border-gray-600">
                {p}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {scenes.map((scene) => (
            <tr key={scene} className="border-b border-gray-700">
              <td className="px-2 py-1 font-mono text-gray-400">{scene}</td>
              {personas.map((p) => {
                const g = grades[scene]?.[p] || '—';
                return (
                  <td key={p} className="px-2 py-1 text-center">
                    {g}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}