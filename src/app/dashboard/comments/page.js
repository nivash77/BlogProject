'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { toast } from 'react-toastify';

export default function CommentsPage() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const load = () => apiFetch('/users/me/comments').then((d)=>setComments(d.comments||[])).catch((e)=>toast.error(e.message||'Failed to load comments')).finally(()=>setLoading(false));
  useEffect(() => { load(); }, []);

  const remove = async (c, key) => {
    if (!window.confirm('Delete this comment?')) return;
    setBusyKey(key);
    try {
      await apiFetch('/users/me/comments', { method:'DELETE', body: JSON.stringify({ postId: c.postId, username: c.username, command: c.command, createdAt: c.createdAt }) });
      setComments((prev) => prev.filter((x) => !(x.postId === c.postId && x.username === c.username && x.command === c.command && x.createdAt === c.createdAt)));
      toast.success('Comment deleted');
    } catch (e) { toast.error(e.message || 'Failed to delete comment'); }
    finally { setBusyKey(''); }
  };

  return (
    <DashboardShell title="My Comments" subtitle="Comments people left on your posts.">
      {loading ? <p className="text-stone-500">Loading comments...</p> : comments.length === 0 ? (
        <p className="text-stone-500">No comments on your posts yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c, i) => {
            const key = `${c.postId}-${i}`;
            return (
            <div key={key} className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-stone-500">On <Link href={`/post/${c.postId}`} className="font-semibold text-accent hover:text-ink">{c.postTitle}</Link></p>
                  <p className="mt-2 text-stone-800"><span className="font-semibold">{c.username}</span>: {c.command}</p>
                  <p className="mt-2 text-xs text-stone-400">{c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}</p>
                </div>
                <button disabled={busyKey===key} onClick={() => remove(c, key)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 inline-flex items-center gap-2">
                  {busyKey===key && <span className="spinner spinner-dark" style={{width:12,height:12}} />}Delete
                </button>
              </div>
            </div>
          );})}
        </div>
      )}
    </DashboardShell>
  );
}
