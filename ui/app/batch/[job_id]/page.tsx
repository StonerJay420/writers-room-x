"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';

interface BatchItem {
  scene_id: string;
  status: string;
  result: any;
}

export default function BatchJobPage() {
  const params = useParams();
  const jobId = params?.job_id as string;
  const [job, setJob] = useState<{ items: BatchItem[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let timer: any;
    const fetchStatus = async () => {
      try {
        const data = await apiFetch<{ job_id: string; items: BatchItem[] }>(`/batch/${jobId}`);
        setJob(data);
        setLoading(false);
        // If any item still queued or running, poll again
        if (data.items.some((i) => i.status === 'queued' || i.status === 'running')) {
          timer = setTimeout(fetchStatus, 2000);
        }
      } catch (err: any) {
        setError(err?.message ?? 'Error loading job');
        setLoading(false);
      }
    };
    fetchStatus();
    return () => clearTimeout(timer);
  }, [jobId]);

  if (loading) return <p className="p-4">Loading job...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;
  if (!job) return <p className="p-4">Job not found.</p>;
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Batch Job {jobId}</h1>
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="text-left">Scene</th>
            <th className="text-left">Status</th>
            <th className="text-left">Result</th>
          </tr>
        </thead>
        <tbody>
          {job.items.map((item) => (
            <tr key={item.scene_id} className="border-b border-gray-700">
              <td className="py-2 font-mono">
                <Link href={`/scene/${item.scene_id}`} className="text-indigo-300 hover:underline">
                  {item.scene_id}
                </Link>
              </td>
              <td>{item.status}</td>
              <td>
                {item.status === 'done' ? (
                  <span className="text-green-500">Ready</span>
                ) : item.status === 'error' ? (
                  <span className="text-red-500">Error</span>
                ) : (
                  <span className="text-yellow-500">Processing</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}