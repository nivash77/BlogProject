'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { toast } from 'react-toastify';
import { Bell, CheckCheck } from 'lucide-react';

function timeAgo(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString();
}

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/users/me/notifications');
      setItems(d.notifications || []);
      setError('');
    } catch (e) { setError(e.message || 'Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try {
      await apiFetch(`/users/me/notifications/${id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
    } catch {}
  };

  const markAll = async () => {
    try {
      await apiFetch('/users/me/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch (e) { toast.error(e.message || 'Failed to mark notifications as read'); }
  };

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <DashboardShell
      title="Notifications"
      subtitle="Updates about your posts and activity."
      actions={unread > 0 ? <button onClick={markAll} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"><CheckCheck className="h-4 w-4" />Mark all read</button> : null}
    >
      {loading && <p className="text-stone-500">Loading notifications...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && (
        items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-stone-400" />
            <p className="mt-3 font-semibold text-ink">No notifications yet</p>
            <p className="mt-1 text-sm text-stone-500">When you publish, get comments, or receive likes, you’ll see them here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div key={n._id} className={`rounded-2xl border p-4 ${n.isRead ? 'border-stone-200 bg-white' : 'border-orange-200 bg-orange-50/40'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-accent shrink-0" />}
                      <p className="font-semibold text-ink">{n.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">{n.message}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-stone-500">
                      <span>{timeAgo(n.createdAt)}</span>
                      {n.link && <Link href={n.link} className="font-semibold text-accent hover:text-ink">Open</Link>}
                    </div>
                  </div>
                  {!n.isRead && <button onClick={() => markRead(n._id)} className="shrink-0 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">Mark read</button>}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </DashboardShell>
  );
}
