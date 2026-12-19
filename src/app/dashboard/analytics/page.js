'use client';
import { useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-ink">{value}</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { apiFetch('/users/me/analytics').then(setData).finally(()=>setLoading(false)); }, []);
  const t = data?.totals || {};
  const monthly = data?.monthly || [];
  const max = Math.max(1, ...monthly.map(m => m.views || 0));

  return (
    <DashboardShell title="My Analytics" subtitle="See how your posts are performing. All data is from your own posts.">
      {loading ? <p className="text-stone-500">Loading analytics...</p> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Stat label="Total views" value={t.totalViews || 0} />
            <Stat label="Unique visitors" value={t.uniqueVisitors || 0} />
            <Stat label="Likes" value={t.totalLikes || 0} />
            <Stat label="Comments" value={t.totalComments || 0} />
            <Stat label="Posts" value={t.totalPosts || 0} />
          </div>

          <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="text-lg font-bold tracking-tight text-ink">Monthly views</h2>
            <p className="text-sm text-stone-500 mb-4">Views grouped by month (from your post data).</p>
            {monthly.length === 0 ? <p className="text-sm text-stone-500">No analytics data yet.</p> : (
              <div className="space-y-3">
                {monthly.map((m) => (
                  <div key={m.month} className="grid grid-cols-[90px_1fr_60px] items-center gap-3">
                    <span className="text-sm text-stone-600">{m.month}</span>
                    <div className="h-3 rounded-full bg-stone-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400" style={{width:`${((m.views||0)/max)*100}%`}} /></div>
                    <span className="text-sm font-medium text-stone-700 text-right">{m.views}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 overflow-x-auto">
            <h2 className="text-lg font-bold tracking-tight text-ink mb-4">Most popular posts</h2>
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-stone-200 text-left text-stone-500"><th className="py-3 pr-4 font-medium">Title</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 pr-4 font-medium">Views</th><th className="py-3 pr-4 font-medium">Likes</th><th className="py-3 font-medium">Comments</th></tr></thead>
              <tbody>
                {(data?.topPosts || []).map((p) => (
                  <tr key={p.id} className="border-b border-stone-100"><td className="py-3 pr-4 font-medium text-ink">{p.title}</td><td className="py-3 pr-4 text-stone-600 capitalize">{p.status || 'published'}</td><td className="py-3 pr-4 text-stone-600">{p.views}</td><td className="py-3 pr-4 text-stone-600">{p.likes}</td><td className="py-3 text-stone-600">{p.comments}</td></tr>
                ))}
                {(data?.topPosts || []).length === 0 && <tr><td colSpan={5} className="py-8 text-center text-stone-500">No post data yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
