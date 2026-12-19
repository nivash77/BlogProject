'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';

export default function ScheduledPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch('/users/me/posts?status=scheduled').then(d=>setPosts(d.posts||[])).finally(()=>setLoading(false)); }, []);
  return (
    <DashboardShell title="Scheduled Posts" subtitle="Posts scheduled to be published later.">
      {loading ? <p className="text-stone-500">Loading scheduled posts...</p> : posts.length === 0 ? (
        <p className="text-stone-500">No scheduled posts.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <div key={p._id} className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink truncate">{p.title}</p>
                <p className="text-sm text-stone-500 mt-1">Scheduled: {p.scheduledAt ? new Date(p.scheduledAt).toLocaleString() : 'No time set'}</p>
              </div>
              <Link href={`/dashboard/posts/${p._id}/edit`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">Edit</Link>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
