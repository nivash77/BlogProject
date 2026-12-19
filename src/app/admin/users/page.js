'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser, isLoggedIn } from '@/utils/auth';
import { toast } from 'react-toastify';

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/admin/users');
      setUsers(d.users || []);
      setError('');
    } catch (e) { setError(e.message || 'Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/Login'); return; }
    const u = getCurrentUser();
    if (u?.role !== 'admin') { router.replace('/dashboard'); return; }
    load();
  }, [router]);

  const toggleRole = async (user) => {
    const next = user.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Change ${user.username} role to ${next}?`)) return;
    try {
      await apiFetch(`/admin/users/${user._id}/role`, { method: 'PATCH', body: JSON.stringify({ role: next }) });
      await load();
    } catch (e) { toast.error(e.message || 'Action failed'); }
  };

  const toggleStatus = async (user) => {
    try {
      await apiFetch(`/admin/users/${user._id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive: !user.isActive }) });
      await load();
    } catch (e) { toast.error(e.message || 'Action failed'); }
  };

  return (
    <DashboardShell title="Users" subtitle="All registered users on the platform.">
      {loading && <p className="text-stone-500">Loading users...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200/80 bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-stone-200 bg-stone-50/70 text-left text-stone-500">
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">DOB</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-stone-100">
                  <td className="px-4 py-3 font-semibold text-ink">{u.username}</td>
                  <td className="px-4 py-3 text-stone-600">{u.DOB || '—'}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.role === 'admin' ? 'bg-orange-50 text-accent' : 'bg-stone-100 text-stone-700'}`}>{u.role || 'user'}</span></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive === false ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{u.isActive === false ? 'Disabled' : 'Active'}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => toggleRole(u)} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">{u.role === 'admin' ? 'Make user' : 'Make admin'}</button>
                      <button onClick={() => toggleStatus(u)} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">{u.isActive === false ? 'Enable' : 'Disable'}</button>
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
