'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch, clearAuth } from '@/utils/api';
import { toast } from 'react-toastify';

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";

export default function SettingsPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const changePassword = async (e) => {
    e.preventDefault();
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    if (password.trim().length < 4) { toast.error('Password must be at least 4 characters.'); return; }
    setSaving(true);
    try {
      await apiFetch('/users/me/password', { method:'POST', body: JSON.stringify({ password }) });
      setPassword(''); setConfirm('');
      toast.success('Password updated successfully.');
    } catch (e) { toast.error(e.message || 'Failed to update password'); }
    finally { setSaving(false); }
  };

  const logout = () => {
    clearAuth();
    router.replace('/Login');
    router.refresh();
  };

  return (
    <DashboardShell title="Account Settings" subtitle="Manage your password and session.">
      <div className="max-w-2xl space-y-8">
        <form onSubmit={changePassword} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">Change password</h2>
            <p className="text-sm text-stone-500 mt-1">Use a strong password you don’t use elsewhere.</p>
          </div>
          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">New password</label><input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} className={inputClass} required /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">Confirm password</label><input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} className={inputClass} required /></div>
          <button disabled={saving} className="btn-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70 inline-flex items-center gap-2">
            {saving && <span className="spinner" />}
            {saving ? 'Updating...' : 'Update password'}
          </button>
        </form>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-bold tracking-tight text-ink">Session</h2>
          <p className="text-sm text-stone-500 mt-1 mb-4">Log out of this account on this device.</p>
          <button onClick={logout} className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Log out</button>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
          <h2 className="text-lg font-bold tracking-tight text-ink">Delete account</h2>
          <p className="text-sm text-stone-600 mt-1">Account deletion needs a backend endpoint and data-handling policy (posts/comments ownership). This UI is intentionally not wired to a destructive action yet.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
