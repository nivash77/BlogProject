'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser, isLoggedIn } from '@/utils/auth';
import { Users, FileText, MessageSquare, Eye, Heart, Shield, BarChart3 } from 'lucide-react';

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-ink">{value}</p>
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-accent border border-orange-100"><Icon className="h-5 w-5" /></span>
      </div>
    </div>
  );
}

function MiniBars({ data, valueKey, labelKey, color = '#ea580c', title, subtitle }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="mb-4">
        <p className="font-bold text-ink">{title}</p>
        {subtitle && <p className="text-sm text-stone-500 mt-1">{subtitle}</p>}
      </div>
      {data.length === 0 ? <p className="text-sm text-stone-500">No data yet.</p> : (
        <div className="space-y-3">
          {data.map((d, i) => {
            const v = Number(d[valueKey]) || 0;
            const pct = Math.max(4, (v / max) * 100);
            return (
              <div key={i}>
                <div className="flex items-center justify-between gap-3 text-sm mb-1">
                  <span className="text-stone-700 truncate">{d[labelKey]}</span>
                  <span className="font-semibold text-stone-900">{v}</span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function GroupedBars({ data }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.posts || 0, d.views || 0, d.likes || 0, d.comments || 0]));
  const series = [
    { key: 'posts', label: 'Posts', color: '#ea580c' },
    { key: 'views', label: 'Views', color: '#2563eb' },
    { key: 'likes', label: 'Likes', color: '#dc2626' },
    { key: 'comments', label: 'Comments', color: '#16a34a' },
  ];
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-ink">Monthly activity</p>
          <p className="text-sm text-stone-500 mt-1">Posts, views, likes and comments by month.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5 text-stone-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>
          ))}
        </div>
      </div>
      {data.length === 0 ? <p className="text-sm text-stone-500">No data yet.</p> : (
        <div className="overflow-x-auto">
          <div className="min-w-[520px] grid gap-4" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0,1fr))` }}>
            {data.map((d) => (
              <div key={d.month} className="flex flex-col items-center gap-2">
                <div className="h-44 w-full flex items-end justify-center gap-1.5 rounded-xl bg-stone-50 px-2 py-2 border border-stone-100">
                  {series.map((s) => {
                    const v = Number(d[s.key]) || 0;
                    const h = Math.max(3, (v / max) * 100);
                    return (
                      <div key={s.key} className="flex-1 flex flex-col items-center justify-end gap-1">
                        <span className="text-[10px] text-stone-500">{v}</span>
                        <div className="w-full rounded-t-md" style={{ height: `${h}%`, background: s.color, minHeight: 3 }} title={`${s.label}: ${v}`} />
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs font-medium text-stone-600">{d.month}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [byAuthor, setByAuthor] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [topPosts, setTopPosts] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/Login'); return; }
    const u = getCurrentUser();
    if (u?.role !== 'admin') { router.replace('/dashboard'); return; }
    apiFetch('/admin/stats')
      .then((d) => {
        setStats(d.stats);
        setMonthly(d.monthly || []);
        setByAuthor(d.byAuthor || []);
        setByCategory(d.byCategory || []);
        setTopPosts(d.topPosts || []);
        setRecentUsers(d.recentUsers || []);
      })
      .catch((e) => setError(e.message || 'Failed to load admin stats'))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <DashboardShell title="Admin overview" subtitle="Platform-wide analytics across users, posts, comments, likes, and views.">
      {loading && <p className="text-stone-500">Loading admin stats...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && stats && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Users} label="Total users" value={stats.usersCount || 0} />
            <Stat icon={FileText} label="Total posts" value={stats.postsCount || 0} />
            <Stat icon={Eye} label="Total views" value={stats.totalViews || 0} />
            <Stat icon={Heart} label="Total likes" value={stats.totalLikes || 0} />
            <Stat icon={MessageSquare} label="Total comments" value={stats.totalComments || 0} />
            <Stat icon={Shield} label="Published" value={stats.publishedCount || 0} />
            <Stat icon={FileText} label="Drafts" value={stats.draftCount || 0} />
            <Stat icon={BarChart3} label="Scheduled" value={stats.scheduledCount || 0} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <GroupedBars data={monthly} />
            <MiniBars data={byAuthor} valueKey="posts" labelKey="author" color="#ea580c" title="Posts by author" subtitle="Who is publishing the most." />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <MiniBars data={byCategory} valueKey="count" labelKey="category" color="#7c3aed" title="Posts by category" subtitle="Content distribution across categories." />
            <MiniBars data={byAuthor.map((a) => ({ ...a, label: a.author, engagement: (a.views || 0) + (a.likes || 0) + (a.comments || 0) }))} valueKey="engagement" labelKey="author" color="#0f766e" title="Engagement by author" subtitle="Views + likes + comments." />
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="font-bold text-ink">Top posts (by views)</p>
                <p className="text-sm text-stone-500 mt-1">Overall post performance across the platform.</p>
              </div>
              <Link href="/admin/posts" className="text-sm font-semibold text-accent hover:text-ink">Manage posts</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50 text-stone-600">
                  <tr>
                    <th className="px-3 py-3 text-left font-medium">Title</th>
                    <th className="px-3 py-3 text-left font-medium">Author</th>
                    <th className="px-3 py-3 text-left font-medium">Category</th>
                    <th className="px-3 py-3 text-left font-medium">Status</th>
                    <th className="px-3 py-3 text-left font-medium">Views</th>
                    <th className="px-3 py-3 text-left font-medium">Likes</th>
                    <th className="px-3 py-3 text-left font-medium">Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {topPosts.map((p) => (
                    <tr key={p.id} className="border-t border-stone-100 align-top">
                      <td className="px-3 py-3 font-medium text-ink max-w-[280px] truncate">{p.title}</td>
                      <td className="px-3 py-3 text-stone-700">{p.author}</td>
                      <td className="px-3 py-3 text-stone-600">{p.category}</td>
                      <td className="px-3 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${p.status === 'published' ? 'bg-green-50 text-green-700' : p.status === 'draft' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'}`}>{p.status}</span></td>
                      <td className="px-3 py-3 text-stone-700">{p.views}</td>
                      <td className="px-3 py-3 text-stone-700">{p.likes}</td>
                      <td className="px-3 py-3 text-stone-700">{p.comments}</td>
                    </tr>
                  ))}
                  {topPosts.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-stone-500">No posts yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="font-bold text-ink">Recent users</p>
                  <p className="text-sm text-stone-500 mt-1">Latest registered users.</p>
                </div>
                <Link href="/admin/users" className="text-sm font-semibold text-accent hover:text-ink">Manage users</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-stone-50 text-stone-600">
                    <tr>
                      <th className="px-3 py-3 text-left font-medium">Username</th>
                      <th className="px-3 py-3 text-left font-medium">Role</th>
                      <th className="px-3 py-3 text-left font-medium">Status</th>
                      <th className="px-3 py-3 text-left font-medium">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentUsers.map((u, i) => (
                      <tr key={i} className="border-t border-stone-100">
                        <td className="px-3 py-3 font-medium text-ink">{u.username}</td>
                        <td className="px-3 py-3 capitalize text-stone-700">{u.role}</td>
                        <td className="px-3 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{u.isActive ? 'Active' : 'Disabled'}</span></td>
                        <td className="px-3 py-3 text-stone-600">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}</td>
                      </tr>
                    ))}
                    {recentUsers.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-stone-500">No users yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="font-bold text-ink">Quick management</p>
              <p className="text-sm text-stone-500 mt-1 mb-4">Jump to admin management screens.</p>
              <div className="grid gap-3">
                <Link href="/admin/users" className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-4 hover:bg-white">
                  <p className="font-semibold text-ink">Manage users</p>
                  <p className="mt-1 text-sm text-stone-500">View users, roles, and account status.</p>
                </Link>
                <Link href="/admin/posts" className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-4 hover:bg-white">
                  <p className="font-semibold text-ink">Manage posts</p>
                  <p className="mt-1 text-sm text-stone-500">Review and remove posts across the platform.</p>
                </Link>
                <Link href="/admin/comments" className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-4 hover:bg-white">
                  <p className="font-semibold text-ink">Manage comments</p>
                  <p className="mt-1 text-sm text-stone-500">Review and remove comments across all posts.</p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
