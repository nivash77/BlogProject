'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { toast } from 'react-toastify';
import { Plus, Pencil, Trash2, Eye, Search } from 'lucide-react';

export default function DashboardPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/users/me/posts');
      setPosts(data.posts || []);
      setError('');
    } catch (e) {
      setError(e.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const categories = useMemo(() => ['all', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))], [posts]);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      const matchQ = !q || (p.title || '').toLowerCase().includes(q.toLowerCase());
      const matchStatus = status === 'all' || (p.status || 'published') === status;
      const matchCat = category === 'all' || p.category === category;
      return matchQ && matchStatus && matchCat;
    });
  }, [posts, q, status, category]);

  const [busyId, setBusyId] = useState('');

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this post?')) return;
    setBusyId(id);
    try {
      await apiFetch(`/posts/${id}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Post deleted');
    } catch (e) {
      toast.error(e.message || 'Failed to delete post');
    } finally {
      setBusyId('');
    }
  };

  const togglePublish = async (post) => {
    const nextStatus = (post.status || 'published') === 'published' ? 'draft' : 'published';
    setBusyId(post._id);
    try {
      const data = await apiFetch(`/posts/${post._id}/publish`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      setPosts((prev) => prev.map((p) => (p._id === post._id ? data.post : p)));
      toast.success(nextStatus === 'draft' ? 'Post moved to draft' : 'Post published');
    } catch (e) {
      toast.error(e.message || 'Failed to update status');
    } finally {
      setBusyId('');
    }
  };

  return (
    <DashboardShell
      title="My Posts"
      subtitle="Manage your stories, drafts, and published articles."
      actions={<Link href="/dashboard/posts/new" className="btn-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> New story</Link>}
    >
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title..." className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10" />
        </label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500">
          {categories.map((c) => <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>)}
        </select>
      </div>

      {loading && <p className="text-stone-500">Loading posts...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200/80 bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-left text-stone-500 bg-stone-50/70">
                <th className="px-4 py-3 font-medium">Post</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Views</th>
                <th className="px-4 py-3 font-medium">Likes</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((post) => (
                <tr key={post._id} className="border-b border-stone-100 align-top">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <img src={post.img || 'https://via.placeholder.com/80x56'} alt="" className="h-14 w-20 rounded-lg object-cover bg-stone-100 border border-stone-200/70" />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink line-clamp-1">{post.title}</p>
                        <p className="text-xs text-stone-500 line-clamp-1 mt-1">{(post.excerpt || post.desc || '').replace(/<[^>]*>/g, ' ').slice(0, 90)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${post.status === 'draft' ? 'bg-amber-50 text-amber-700' : post.status === 'scheduled' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>{post.status || 'published'}</span></td>
                  <td className="px-4 py-4 text-stone-600">{post.category || '—'}</td>
                  <td className="px-4 py-4 text-stone-600">{post.views || 0}</td>
                  <td className="px-4 py-4 text-stone-600">{post.likes || 0}</td>
                  <td className="px-4 py-4 text-stone-600">{(() => { const d = post.updatedAt || post.createdAt || post.date; if (!d) return '-'; const dt = new Date(d); return Number.isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); })()}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button disabled={busyId===post._id} onClick={() => togglePublish(post)} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60 inline-flex items-center gap-1">
                        {busyId===post._id && <span className="spinner spinner-dark" style={{width:12,height:12}} />}
                        {(post.status || 'published') === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <Link href={`/post/${post._id}`} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"><Eye className="h-3.5 w-3.5" />View</Link>
                      <Link href={`/dashboard/posts/${post._id}/edit`} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"><Pencil className="h-3.5 w-3.5" />Edit</Link>
                      <button disabled={busyId===post._id} onClick={() => handleDelete(post._id)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-stone-500">No posts found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
