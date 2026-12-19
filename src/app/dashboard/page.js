'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { FileText, Eye, Heart, MessageSquare, FileClock, ArrowUpRight, Plus } from 'lucide-react';

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-ink">{value}</p>
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-accent border border-orange-100">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

function ViewsChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.views || 0));
  const width = 700;
  const height = 220;
  const pad = 30;
  const points = data.length
    ? data.map((d, i) => {
        const x = pad + (i * (width - pad * 2)) / Math.max(1, data.length - 1);
        const y = height - pad - ((d.views || 0) / max) * (height - pad * 2);
        return `${x},${y}`;
      }).join(' ')
    : '';
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">Views over time</h2>
          <p className="text-sm text-stone-500">Based on your post view data.</p>
        </div>
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-stone-500 py-10 text-center">No view data yet. Publish posts to start tracking performance.</p>
      ) : (
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[520px] h-56">
            <line x1={pad} y1={height-pad} x2={width-pad} y2={height-pad} stroke="#e7e5e4" />
            <line x1={pad} y1={pad} x2={pad} y2={height-pad} stroke="#e7e5e4" />
            <polyline fill="none" stroke="#ea580c" strokeWidth="3" points={points} />
            {data.map((d, i) => {
              const x = pad + (i * (width - pad * 2)) / Math.max(1, data.length - 1);
              const y = height - pad - ((d.views || 0) / max) * (height - pad * 2);
              return <g key={d.date}><circle cx={x} cy={y} r="4" fill="#ea580c" /><text x={x} y={height-8} textAnchor="middle" fontSize="10" fill="#78716c">{d.date.slice(5)}</text></g>;
            })}
            <text x="6" y={pad+4} fontSize="10" fill="#78716c">{max}</text>
            <text x="10" y={height-pad} fontSize="10" fill="#78716c">0</text>
          </svg>
        </div>
      )}
    </div>
  );
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/dashboard/overview')
      .then(setData)
      .catch((e) => setError(e.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};

  return (
    <DashboardShell
      title="Overview"
      subtitle="A quick look at how your blog is doing."
      actions={
        <Link href="/dashboard/posts/new" className="btn-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Write a story
        </Link>
      }
    >
      {loading && <p className="text-stone-500">Loading overview...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard icon={FileText} label="Published posts" value={stats.totalPublished || 0} />
            <StatCard icon={FileClock} label="Drafts" value={stats.totalDrafts || 0} />
            <StatCard icon={Eye} label="Total views" value={stats.totalViews || 0} />
            <StatCard icon={Heart} label="Total likes" value={stats.totalLikes || 0} />
            <StatCard icon={MessageSquare} label="Comments" value={stats.totalComments || 0} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <ViewsChart data={data?.viewsByDay || []} />
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold tracking-tight text-ink">Most popular posts</h2>
              <p className="text-sm text-stone-500 mb-4">By total views.</p>
              <div className="space-y-3">
                {(data?.popularPosts || []).length === 0 && <p className="text-sm text-stone-500">No posts yet.</p>}
                {(data?.popularPosts || []).map((post) => (
                  <Link key={post._id} href={`/dashboard/posts/${post._id}/edit`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-stone-50">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{post.title}</p>
                      <p className="text-xs text-stone-500">{post.views || 0} views</p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-stone-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-ink">Recent articles</h2>
                <p className="text-sm text-stone-500">Your latest posts across all statuses.</p>
              </div>
              <Link href="/dashboard/posts" className="text-sm font-semibold text-accent hover:text-ink">View all</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-stone-500">
                    <th className="py-3 pr-4 font-medium">Title</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Views</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentPosts || []).map((post) => (
                    <tr key={post._id} className="border-b border-stone-100">
                      <td className="py-3 pr-4 font-medium text-ink">{post.title}</td>
                      <td className="py-3 pr-4"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 capitalize">{post.status || 'published'}</span></td>
                      <td className="py-3 pr-4 text-stone-600">{post.views || 0}</td>
                      <td className="py-3 pr-4 text-stone-600">{(() => { const d = post.updatedAt || post.createdAt || post.date; if (!d) return '-'; const dt = new Date(d); return Number.isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); })()}</td>
                      <td className="py-3"><Link href={`/dashboard/posts/${post._id}/edit`} className="font-semibold text-accent hover:text-ink">Edit</Link></td>
                    </tr>
                  ))}
                  {(data?.recentPosts || []).length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-stone-500">No posts yet. <Link href="/dashboard/posts/new" className="text-accent font-semibold">Write your first story</Link>.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
