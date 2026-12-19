'use client';
import { useEffect, useRef, useState } from 'react';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch, setAuth, getStoredUser } from '@/utils/api';
import { toast } from 'react-toastify';
import { Camera, Trash2 } from 'lucide-react';

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";

function resizeImage(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function DashboardProfilePage() {
  const [form, setForm] = useState({ username:'', DOB:'', avatar:'' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    const local = getStoredUser();
    if (local?.username) setForm((f) => ({ ...f, username: local.username, avatar: local.avatar || '' }));
    apiFetch('/users/me').then((d) => {
      const u = d.user || {};
      setForm((f) => ({ ...f, username: u.username || f.username, DOB: u.DOB || '', avatar: u.avatar || '' }));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const onPickImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image is too large (max 5MB)'); return; }
    try {
      const dataUrl = await resizeImage(file, 256);
      setForm((f) => ({ ...f, avatar: dataUrl }));
      toast.info('Image ready. Click Save profile to apply.');
    } catch (err) {
      toast.error(err.message || 'Failed to process image');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeAvatar = () => {
    setForm((f) => ({ ...f, avatar: '' }));
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const d = await apiFetch('/users/me', { method:'PUT', body: JSON.stringify({ DOB: form.DOB, avatar: form.avatar }) });
      setAuth({ token: localStorage.getItem('token'), user: d.user });
      setForm((f) => ({ ...f, avatar: d.user?.avatar || '' }));
      toast.success('Profile updated successfully.');
    } catch (e) { toast.error(e.message || 'Failed to update profile'); }
    finally { setSaving(false); }
  };

  return (
    <DashboardShell title="My Profile" subtitle="Manage your public author information.">
      {loading ? <p className="text-stone-500">Loading profile...</p> : (
        <form onSubmit={save} className="max-w-2xl space-y-5">
          <div className="flex items-center gap-5">
            <div className="relative">
              {form.avatar ? (
                <img src={form.avatar} alt="Profile" className="h-20 w-20 rounded-2xl object-cover border border-stone-200 bg-stone-100" />
              ) : (
                <div className="h-20 w-20 rounded-2xl border border-orange-100 bg-orange-50 flex items-center justify-center text-2xl font-bold text-accent">
                  {(form.username || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-stone-800">Profile photo</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                  <Camera className="h-4 w-4" />
                  Upload photo
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickImage} />
                </label>
                {form.avatar && (
                  <button type="button" onClick={removeAvatar} className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                )}
              </div>
              <p className="text-xs text-stone-500">JPG/PNG, small image recommended. It will be resized automatically.</p>
            </div>
          </div>

          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">Username</label><input value={form.username} disabled className={`${inputClass} bg-stone-50 text-stone-500`} /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-stone-800">Date of birth</label><input type="date" value={form.DOB || ''} onChange={(e)=>setForm({...form,DOB:e.target.value})} className={inputClass} /></div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Bio, location, and website fields can be added to the user model next. Current profile supports photo, username, and date of birth.</div>
          <button disabled={saving} className="btn-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70 inline-flex items-center gap-2">
            {saving && <span className="spinner" />}
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      )}
    </DashboardShell>
  );
}
