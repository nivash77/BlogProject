'use client';
import { useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch, setAuth, getStoredUser } from '@/utils/api';
import { toast } from 'react-toastify';

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";

export default function DashboardProfilePage() {
  const [form, setForm] = useState({ username:'', DOB:'' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const local = getStoredUser();
    if (local?.username) setForm((f) => ({ ...f, username: local.username }));
    apiFetch('/users/me').then((d) => {
      const u = d.user || {};
      setForm((f) => ({ ...f, username: u.username || f.username, DOB: u.DOB || '' }));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const d = await apiFetch('/users/me', { method:'PUT', body: JSON.stringify({ DOB: form.DOB }) });
      setAuth({ token: localStorage.getItem('token'), user: d.user });
      toast.success('Profile updated successfully.');
    } catch (e) { toast.error(e.message || 'Failed to update profile'); }
    finally { setSaving(false); }
  };

  return (
    <DashboardShell title="My Profile" subtitle="Manage your public author information.">
      {loading ? <p className="text-stone-500">Loading profile...</p> : (
        <form onSubmit={save} className="max-w-2xl space-y-4">
          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">Username</label><input value={form.username} disabled className={`${inputClass} bg-stone-50 text-stone-500`} /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">Date of birth</label><input type="date" value={form.DOB || ''} onChange={(e)=>setForm({...form,DOB:e.target.value})} className={inputClass} /></div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Bio, location, website, and avatar fields can be added to the user model next. Current profile supports username and date of birth.</div>
          <button disabled={saving} className="btn-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70 inline-flex items-center gap-2">
            {saving && <span className="spinner" />}
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      )}
    </DashboardShell>
  );
}
