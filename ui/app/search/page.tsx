"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<'all' | 'codex' | 'manuscript'>('all');
  const [results, setResults] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performSearch = async () => {
    const q = query.trim();
    if (!q) {
      setError('Please enter a search term');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resp = await apiFetch<any>(`/search?q=${encodeURIComponent(q)}&type=${type}`);
      setResults(resp.results);
    } catch (err: any) {
      setError(err?.message ?? 'Error searching');
    } finally {
      setLoading(false);
    }
  };

  const highlight = (excerpt: string) => {
    if (!query) return excerpt;
    const regex = new RegExp(`(${query.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    return excerpt.split(regex).map((part, idx) =>
      regex.test(part) ? (
        <span key={idx} className="bg-yellow-600 text-black px-0.5">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      ),
    );
  };

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Global Search</h1>
      <div className="flex space-x-2 mb-4">
        <input
          type="text"
          className="flex-1 rounded bg-gray-800 border border-gray-600 p-2"
          placeholder="Search term..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') performSearch();
          }}
        />
        <select
          className="rounded bg-gray-800 border border-gray-600 p-2"
          value={type}
          onChange={(e) => setType(e.target.value as any)}
        >
          <option value="all">All</option>
          <option value="manuscript">Scenes</option>
          <option value="codex">Codex</option>
        </select>
        <button
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded"
          onClick={performSearch}
          disabled={loading}
        >
          Search
        </button>
      </div>
      {error && <p className="text-red-500 mb-4">{error}</p>}
      {loading && <p className="animate-pulse">Searching...</p>}
      {results && results.length === 0 && <p>No results.</p>}
      {results && results.length > 0 && (
        <ul className="space-y-4">
          {results.map((res) => (
            <li key={res.id} className="border border-gray-700 rounded p-3">
              <div className="text-xs uppercase text-gray-400 mb-1">{res.type === 'scene' ? 'Scene' : 'Codex'}</div>
              {res.type === 'scene' ? (
                <Link href={`/scene/${res.id}`} className="text-indigo-400 hover:underline font-mono">
                  {res.id}
                </Link>
              ) : (
                <span className="font-mono text-indigo-400">{res.id}</span>
              )}
              <p className="mt-2 text-sm text-gray-300 break-words">
                {highlight(res.excerpt)}
              </p>
              {res.type === 'codex' && (
                <p className="mt-1 text-xs text-gray-500">{res.source_path}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}