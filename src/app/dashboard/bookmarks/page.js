'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { toast } from 'react-toastify';

export default function BookmarksPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const load = () => apiFetch('/users/me/bookmarks').then((d)=>setPosts(d.posts||[])).catch((e)=>toast.error(e.message||'Failed to load bookmarks')).finally(()=>setLoading(false));
  useEffect(() => { load(); }, []);
  const remove = async (id) => {
    setBusyId(id);
    try {
      await apiFetch(`/posts/${id}/bookmark`, { method:'DELETE' });
      setPosts((prev)=>prev.filter((p)=>p._id !== id));
      toast.success('Bookmark removed');
    } catch (e) { toast.error(e.message || 'Failed to remove bookmark'); }
    finally { setBusyId(''); }
  };
  return (
    <DashboardShell title="Saved Articles" subtitle="Articles you bookmarked to read later.">
      {loading ? <p className="text-stone-500">Loading saved articles...</p> : posts.length === 0 ? (
        <p className="text-stone-500">No saved articles yet. Open a post and save it to see it here.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((p) => (
            <article key={p._id} className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
              <img src={p.img || 'https://via.placeholder.com/400x200'} alt={p.title} className="h-40 w-full object-cover" />
              <div className="p-4">
                <p className="text-xs text-stone-500">{p.category}</p>
                <h3 className="mt-1 font-bold text-ink line-clamp-2">{p.title}</h3>
                <div className="mt-4 flex items-center gap-3">
                  <Link href={`/post/${p._id}`} className="text-sm font-semibold text-accent hover:text-ink">Read</Link>
                  <button disabled={busyId===p._id} onClick={()=>remove(p._id)} className="text-sm font-semibold text-stone-500 hover:text-red-600 disabled:opacity-60 inline-flex items-center gap-2">
                    {busyId===p._id && <span className="spinner spinner-dark" style={{width:12,height:12}} />}Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
