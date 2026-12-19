'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser, isLoggedIn } from '@/utils/auth';
import { toast } from 'react-toastify';

export default function AdminPostsPage() {
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const d = await apiFetch('/admin/posts'); setPosts(d.posts || []); setError(''); }
    catch (e) { setError(e.message || 'Failed to load posts'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/Login'); return; }
    const u = getCurrentUser();
    if (u?.role !== 'admin') { router.replace('/dashboard'); return; }
    load();
  }, [router]);

  const del = async (id) => {
    if (!window.confirm('Delete this post?')) return;
    try { await apiFetch(`/admin/posts/${id}`, { method: 'DELETE' }); setPosts((p) => p.filter((x) => x._id !== id)); }
    catch (e) { toast.error(e.message || 'Action failed'); }
  };

  return (
    <DashboardShell title="All posts" subtitle="Every post on the platform.">
      {loading && <p className="text-stone-500">Loading posts...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200/80 bg-white">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="border-b border-stone-200 bg-stone-50/70 text-left text-stone-500">
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Author</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Likes</th>
              <th className="px-4 py-3 font-medium">Comments</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p._id} className="border-b border-stone-100">
                  <td className="px-4 py-3 font-semibold text-ink max-w-[260px] truncate">{p.title}</td>
                  <td className="px-4 py-3 text-stone-600">{p.author}</td>
                  <td className="px-4 py-3 text-stone-600">{p.category || '—'}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 capitalize">{p.status || 'published'}</span></td>
                  <td className="px-4 py-3 text-stone-600">{p.views || 0}</td>
                  <td className="px-4 py-3 text-stone-600">{p.likes || 0}</td>
                  <td className="px-4 py-3 text-stone-600">{Array.isArray(p.commands) ? p.commands.length : 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link href={`/post/${p._id}`} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">View</Link>
                      <button onClick={() => del(p._id)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
