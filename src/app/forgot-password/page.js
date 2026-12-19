'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

const inputClass = "w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-500/15";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setMessage('');
    if (newPassword !== confirmPassword) {
      const msg = 'New password and confirm password do not match';
      setError(msg); toast.error(msg); setLoading(false); return;
    }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, oldPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update password');
      const msg = data.message || 'Password updated successfully.';
      setMessage(msg);
      toast.success(msg);
      setTimeout(() => router.push('/Login'), 1200);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass mx-auto w-full max-w-md px-6 md:px-8 py-9 mt-10 mb-24 rounded-[2rem]">
      <h1 className="text-4xl font-bold tracking-tight text-ink">Change password</h1>
      <p className="mt-3 text-stone-600">Enter your email, old password, and your new password.</p>

      {error && <div className="mt-6 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">{error}</div>}
      {message && <div className="mt-6 p-3 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg">{message}</div>}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label className="block text-sm font-medium text-stone-800">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your registered email" className={`${inputClass} mt-1.5`} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-800">Old password</label>
          <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} placeholder="Enter old password" className={`${inputClass} mt-1.5`} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-800">New password</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" className={`${inputClass} mt-1.5`} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-800">Confirm new password</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className={`${inputClass} mt-1.5`} required />
        </div>
        <button type="submit" disabled={loading} className="btn-gradient w-full py-3 text-white font-semibold rounded-full disabled:opacity-70 inline-flex items-center justify-center gap-2">
          {loading && <span className="spinner" />}
          {loading ? 'Updating password...' : 'Update password'}
        </button>
      </form>

      <p className="mt-6 text-sm text-stone-600">
        Back to <Link href="/Login" className="font-semibold text-accent hover:text-ink">Log in</Link>
      </p>
    </div>
  );
}
