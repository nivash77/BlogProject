'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser, isLoggedIn } from '@/utils/auth';
import { toast } from 'react-toastify';

export default function AdminCommentsPage() {
  const router = useRouter();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const d = await apiFetch('/admin/comments'); setComments(d.comments || []); setError(''); }
    catch (e) { setError(e.message || 'Failed to load comments'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/Login'); return; }
    const u = getCurrentUser();
    if (u?.role !== 'admin') { router.replace('/dashboard'); return; }
    load();
  }, [router]);

  const del = async (c) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await apiFetch('/admin/comments', { method: 'DELETE', body: JSON.stringify({ postId: c.postId, username: c.username, command: c.command, createdAt: c.createdAt }) });
      await load();
    } catch (e) { toast.error(e.message || 'Action failed'); }
  };

  return (
    <DashboardShell title="All comments" subtitle="Comments across all posts.">
      {loading && <p className="text-stone-500">Loading comments...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200/80 bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead><tr className="border-b border-stone-200 bg-stone-50/70 text-left text-stone-500">
              <th className="px-4 py-3 font-medium">Comment</th>
              <th className="px-4 py-3 font-medium">By</th>
              <th className="px-4 py-3 font-medium">Post</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr></thead>
            <tbody>
              {comments.map((c, i) => (
                <tr key={`${c.postId}-${i}`} className="border-b border-stone-100 align-top">
                  <td className="px-4 py-3 text-stone-700 max-w-[360px]"><p className="line-clamp-3">{c.command}</p></td>
                  <td className="px-4 py-3 text-stone-600">{c.username}</td>
                  <td className="px-4 py-3 text-stone-600 max-w-[220px] truncate">{c.postTitle}</td>
                  <td className="px-4 py-3 text-stone-600">{c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-3"><button onClick={() => del(c)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">Delete</button></td>
                </tr>
              ))}
              {comments.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-500">No comments found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
