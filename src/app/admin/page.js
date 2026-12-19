'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser, isLoggedIn } from '@/utils/auth';
import { Users, FileText, MessageSquare, Eye, Heart, Shield } from 'lucide-react';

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

export default function AdminOverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/Login'); return; }
    const u = getCurrentUser();
    if (u?.role !== 'admin') { router.replace('/dashboard'); return; }
    apiFetch('/admin/stats')
      .then((d) => setStats(d.stats))
      .catch((e) => setError(e.message || 'Failed to load admin stats'))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <DashboardShell title="Admin overview" subtitle="Platform-wide stats across users, posts, and comments.">
      {loading && <p className="text-stone-500">Loading admin stats...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Users} label="Total users" value={stats.usersCount || 0} />
            <Stat icon={FileText} label="Total posts" value={stats.postsCount || 0} />
            <Stat icon={Eye} label="Total views" value={stats.totalViews || 0} />
            <Stat icon={Heart} label="Total likes" value={stats.totalLikes || 0} />
            <Stat icon={MessageSquare} label="Total comments" value={stats.totalComments || 0} />
            <Stat icon={Shield} label="Published" value={stats.publishedCount || 0} />
            <Stat icon={FileText} label="Drafts" value={stats.draftCount || 0} />
            <Stat icon={FileText} label="Scheduled" value={stats.scheduledCount || 0} />
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Link href="/admin/users" className="rounded-2xl border border-stone-200 bg-white p-5 hover:bg-stone-50">
              <p className="font-bold text-ink">Manage users</p>
              <p className="mt-1 text-sm text-stone-500">View users, roles, and account status.</p>
            </Link>
            <Link href="/admin/posts" className="rounded-2xl border border-stone-200 bg-white p-5 hover:bg-stone-50">
              <p className="font-bold text-ink">Manage posts</p>
              <p className="mt-1 text-sm text-stone-500">Review and remove posts across the platform.</p>
            </Link>
            <Link href="/admin/comments" className="rounded-2xl border border-stone-200 bg-white p-5 hover:bg-stone-50">
              <p className="font-bold text-ink">Manage comments</p>
              <p className="mt-1 text-sm text-stone-500">Review and remove comments across all posts.</p>
            </Link>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
