'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';

export default function DraftsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch('/users/me/posts?status=draft').then(d=>setPosts(d.posts||[])).finally(()=>setLoading(false)); }, []);
  return (
    <DashboardShell title="Drafts" subtitle="Posts you’ve saved but not published yet.">
      {loading ? <p className="text-stone-500">Loading drafts...</p> : posts.length === 0 ? (
        <p className="text-stone-500">No drafts yet. <Link href="/dashboard/posts/new" className="text-accent font-semibold">Start a new story</Link>.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <div key={p._id} className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink truncate">{p.title || 'Untitled draft'}</p>
                <p className="text-sm text-stone-500 mt-1">{p.date || 'No date'} · {p.category || 'Uncategorized'}</p>
              </div>
              <Link href={`/dashboard/posts/${p._id}/edit`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">Continue writing</Link>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
